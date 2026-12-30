import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedOrder,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { findingsOf } from "../finding-placing/findingsOf";
import { locateFindings } from "../finding-placing/locateFindings";
import type { IStated } from "../joint-keeping/IStated";
import { boundRates } from "../joint-keeping/boundRates";
import type { IPasses } from "../leg-solving/IPasses";
import { settleJoint } from "../pose-solve/settleJoint";
import { placeCarried } from "../root-carrying/placeCarried";
import type { IRateBound } from "../schedule-setting/IRateBound";
import type { prepareMassWriters } from "../solve-order/prepareMassWriters";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import type { askKeys } from "../statement-measuring/askKeys";
import type { IHung } from "./IHung";
import type { IPoseHistory } from "./IPoseHistory";
import type { IPoseSolids } from "./IPoseSolids";
import type { IRigWeight } from "./IRigWeight";
import type { RepeatsAnswer } from "./RepeatsAnswer";
import { goAlong } from "./goAlong";
import { indexPairs } from "./indexPairs";
import { narrowPose } from "./narrowPose";
import { prepareContactReserve } from "./prepareContactReserve";
import { solidsOf } from "./solidsOf";
import { standFolded } from "./standFolded";
import { weighUnknowns } from "./weighUnknowns";

/**
 * Find one pose that serves everything that holds at a moment.
 *
 * The parts are solved in their order, each on what the parts before it have found. A
 * body that is carried follows its holder without a solve, and it does so before a part
 * reads it. A joint of which nothing but its own value is asked is set to it without a question.
 * A pose with something wrong in it is played, and what is wrong is told.
 */
export function solveMoment(
  props: IMomentRequest,
): IAutoMovieStagingResult<Omit<ISolvedKnot, "second">> {
  const { passes, staging, reads, order, kept } = props;
  const carry = (
    pose: IAutoMovieResolvedPose,
    changed: readonly IAutoMovieResolvedPart.IUnknown[] | null,
  ): IAutoMovieStagingResult<IAutoMovieResolvedPose> => {
    if (order.carried.length === 0) return { success: true, value: pose };
    let carried: IAutoMovieResolvedOrder["carried"] = order.carried;
    if (changed !== null) {
      if (changed.length === 0) return { success: true, value: pose };
      // Holders come first. Moving one also moves every load in the chain
      // below it, while a separate solve cannot change either rigid frame.
      const whole: Set<number> = new Set();
      carried = carried.filter(({ body, statement }) => {
        const isMoved: boolean = staging.statements[statement]!.frames.slice(0, 2).some((
          frame,
        ) =>
          frame.type !== "fixed" || whole.has(frame.body) ||
          changed.some((one) => one.body === frame.body && movesLink(staging.bodies[one.body]!.rig, one, frame.link)));
        if (!isMoved) return false;
        whole.add(body);
        return true;
      });
      if (carried.length === 0) return { success: true, value: pose };
    }
    return placeCarried({
      passes,
      staging,
      reads,
      seconds: props.seconds,
      second: props.second,
      side: props.side,
      carried,
      kept,
      pose,
    });
  };

  let pose: IAutoMovieResolvedPose = props.near;
  // A single part looks at the pairs once anyway.
  const index: ReturnType<typeof indexPairs> | null = props.solids === null || order.parts.length < 2
    ? null
    : indexPairs(props.solids.solids.pairs);
  const reserve = index && props.solids
    ? prepareContactReserve(props, props.solids.solids, index)
    : undefined;
  const parts: AutoMovieKinematicsPoseSolve.ISolved[] = [];
  /** What has moved since the loads were placed, or `null` before that. Setting a single joint reads none of them. */
  let moved: IAutoMovieResolvedPart.IUnknown[] | null = null;
  const place = (): IAutoMovieStagingResult<IAutoMovieResolvedPose> => {
    const placed: IAutoMovieStagingResult<IAutoMovieResolvedPose> = carry(
      pose,
      moved,
    );
    moved = [];
    return placed;
  };
  const take = (
    part: IAutoMovieResolvedPart,
    solved: AutoMovieKinematicsPoseSolve.ISolved,
  ): void => {
    const { bodies: found } = solved.pose;
    if (found.length === 1) {
      const only = found[0]!;
      pose =
        { bodies: pose.bodies.map((one) => one.body === only.body ? only : one) };
    } else if (found.length > 1) {
      const replacements = new Map<number, IAutoMovieResolvedPose.IBody>();
      for (const one of found)
        if (!replacements.has(one.body)) replacements.set(one.body, one);
      pose =
        { bodies: pose.bodies.map((one) => replacements.get(one.body) ?? one) };
    }
    if (moved !== null)
      for (const unknown of part.unknowns) moved.push(unknown);
  };
  // Only a fresh position question can settle directly at `near` without a search.
  const isFreshPosition: boolean = props.guess === null && props.former === undefined &&
    props.rates === undefined && order.carried.length === 0 && !props.hung?.length &&
    props.ways.length === 0 && props.rolled.length === 0 && props.tied.length === 0 &&
    props.tracks.length === 0;
  const independent: readonly number[] = isFreshPosition ? props.bases : [];
  // The ordering has already joined every writer. When no joint can
  // move the centre, one part must still report the fixed residual,
  // including the velocity of the closed root and closed ancestors.
  let owners: Map<number, IAutoMovieResolvedPart> | undefined;
  if (props.movesMass && props.masses.length && order.parts.length > 1) {
    owners = new Map();
    for (const part of order.parts)
      for (const one of part.unknowns)
        if (!owners.has(one.body) || props.movesMass(staging.bodies[one.body]!.rig, one))
          owners.set(one.body, part);
  }
  for (const part of order.parts) {
    const bodies: readonly number[] = part.unknowns.map(
      (unknown) => unknown.body,
    );
    const weights: ReturnType<typeof weighUnknowns> = weighUnknowns({
      staging,
      part,
      stated: props.stated,
      bases: props.bases,
      ...(props.weights && { weights: props.weights }),
      ...(props.carried === undefined ? {} : { carried: props.carried }),
    });
    const masses: IMomentRequest["masses"] = props.masses.filter(({ bodies: group }) =>
      group.some((body) => owners ? owners.get(body) === part : bodies.includes(body)));
    const solids: IPoseSolids["solids"] | null = props.solids === null
      ? null
      : solidsOf(
          props.solids.solids,
          props.solids.first,
          new Set(bodies),
          new Set(),
          new Set(part.statements),
          { staging, reads, unknowns: part.unknowns, ...(index && { index }), ...(reserve && { reserve }) },
        );
    const keyed = part.statements.length === 1 &&
      staging.statements[part.statements[0]!]?.statement.type === "keys";
    const known: AutoMovieKinematicsPoseSolve.ISolved | null = props.reach === undefined &&
      masses.length === 0 && solids === null && (!keyed || isFreshPosition)
      ? settleJoint(
          {
            staging,
            part,
            second: props.second,
            side: props.side,
            seconds: props.seconds,
            near: pose,
            ...weights,
          },
          independent,
          passes.isTied,
          isFreshPosition,
          props.keys,
        )
      : null;
    if (known !== null) {
      parts.push(known);
      take(part, known);
      continue;
    }
    const before: IAutoMovieStagingResult<IAutoMovieResolvedPose> = place();
    if (!before.success) return before;
    pose = props.hung === undefined || masses.length > 0
      ? before.value
      : goAlong(staging, passes.sweepTree, before.value, part.unknowns, props.hung);
    const folded: IAutoMovieResolvedPose | null = props.guess !== null || props.stood === undefined
      ? null
      : standFolded(staging, passes.sweepTree, pose, part, props.stood);
    // An answer from before a chain was bent to its present side can stand on the other one.
    const again: AutoMovieKinematicsPoseSolve.ISolved | null = masses.length > 0 || props.rates !== undefined || folded !== null ||
      props.reach !== undefined || props.guess !== null || props.former !== undefined || props.repeats === undefined
      ? null
      : props.repeats(
          part,
          pose,
          solids === null ? null : { solids, first: props.solids!.first },
          kept,
        );
    if (again !== null) {
      parts.push(again);
      take(part, again);
      continue;
    }
    const { props: asked, widen } = narrowPose({
      staging,
      part,
      second: props.second,
      side: props.side,
      seconds: props.seconds,
      near: pose,
      ...weights,
      guess: props.guess ?? folded,
      ...(props.former === undefined ? {} : { former: props.former }),
      kept,
      ways: props.ways.filter((way) => part.statements.includes(way.statement)),
      rolled: props.rolled.filter(({ statement }) =>
        part.statements.includes(statement),
      ),
      tied: props.tied.filter(({ statement }) =>
        part.statements.includes(statement),
      ),
      tracks: props.tracks,
      // An addition on a frame is laid over the finished movement, so no pose asks for it.
      moved: [],
      solids,
      bases: null,
      masses,
      reach: props.reach ?? null,
      rates: props.rates === undefined
        ? null
        : boundRates(part.unknowns, props.rates),
      rounds: ROUNDS,
      ...(passes.boundReach === undefined ? {} : { boundReach: passes.boundReach }),
    });
    const run = (): ReturnType<IPasses["solvePose"]> =>
      passes.solvePose(`${props.unit}/${staging.bodies[bodies[0]!]!.id}`, asked);
    const solved = locateFindings(
      staging,
      asked.staging.statements,
      order.parts.length > 1 && props.history?.component
        ? props.history.component(props.second, props.side, run)
        : run(),
    );
    const found: AutoMovieKinematicsPoseSolve.ISolved | null = solved.value;
    if (found === null)
      return { success: false, value: null, errors: findingsOf(solved) };
    findingsOf(solved).forEach((finding) => passes.tell(finding));
    parts.push(widen(found));
    take(part, found);
  }
  const last: IAutoMovieStagingResult<IAutoMovieResolvedPose> = place();
  if (!last.success) return last;
  const yields: readonly number[] = parts.flatMap((part) =>
    Array.from(part.yields ?? []),
  );
  return {
    success: true,
    value: {
      pose: last.value,
      asked: order.parts,
      parts,
      ...(order.carried.length === 0 ? {} : { carried: order.carried }),
      ...(yields.length === 0 ? {} : { yields: Int32Array.from(yields) }),
    },
  };
}

/** Whether some freedoms of a body move one of its links. One that leads others may move any of them. */
function movesLink(
  { couplings, coordinates: all, links }: IAutoMovieResolvedRig,
  { root, coordinates }: IAutoMovieResolvedPart.IUnknown,
  link: number,
): boolean {
  if (root) return true;
  if (coordinates.length === 0) return false;
  return couplings.length > 0 || coordinates.some((coordinate) => {
    const { link: own } = all[coordinate]!;
    return own >= 0 && own <= link && link <= links[own]!.last;
  });
}

/** Rounds after which a solve gives up. Then its answer counts as undecided. ASSUMED: a solve that begins near its answer needs a few. */
const ROUNDS: number = 20;

/** What one moment is solved from. */
interface IMomentRequest {
  /** Position rows prepared for this solve plan and its clock. */
  readonly keys?: typeof askKeys;
  readonly history?: IPoseHistory;
  readonly passes: Pick<IPasses, "sweepTree" | "placeFrames" | "solvePose" | "tell"> &
    Partial<Pick<IPasses, "boundReach" | "isTied">>;
  readonly staging: IAutoMovieResolvedStaging;
  readonly reads: IAutoMovieResolvedReads;
  /** Name of the moment, which its records are kept under. */
  readonly unit: string;
  readonly second: number;
  readonly side: AutoMovieCompilerSide;
  readonly seconds: Float64Array;
  /** What is solved together there, and what follows without a solve. */
  readonly order: IAutoMovieResolvedOrder;
  /** Every participating body, from which the answer departs as little as it can. */
  readonly near: IAutoMovieResolvedPose;
  readonly guess: IAutoMovieResolvedPose | null;
  /** Where joints that start at their rest were solved last, for a chain that shows no side in its start. Absent, none was. */
  readonly stood?: ReadonlyMap<number, ReadonlyMap<number, number>>;
  /** The answer that the same statements had here before, from which each part goes on. Absent for a new question. */
  readonly former?: IAutoMovieResolvedPose;
  /** Neighbouring poses that bound the travel of the joints. */
  readonly reach?: AutoMovieKinematicsPoseSolve.IReach;
  /** What hangs on a link that this moment moves, and goes along with it before it is searched. Absent, each starts at `near`. */
  readonly hung?: readonly IHung[];
  readonly kept: readonly AutoMovieKinematicsPoseSolve.IKept[];
  readonly ways: AutoMovieKinematicsPoseSolve.IProps["ways"];
  /** Where each round side is after its way until then. */
  readonly rolled: NonNullable<AutoMovieKinematicsPoseSolve.IProps["rolled"]>;
  /** What the couplings in force remember there. */
  readonly tied: NonNullable<AutoMovieKinematicsPoseSolve.IProps["tied"]>;
  readonly masses: readonly AutoMovieKinematicsPoseSolve.IMassPlace[];
  /** For independent chains of a single body, which ones can move its mass. */
  readonly movesMass?: ReturnType<typeof prepareMassWriters>;
  /** What has to be kept apart there, or `null` for nothing. */
  readonly solids: IPoseSolids | null;
  /** Gives the answer that a part got before where its question is the same. Absent, each part is asked. */
  readonly repeats?: RepeatsAnswer;
  /** Bounds of the rates, where some are asked. */
  readonly rates?: IRateBound;
  /** Which freedoms have a value from a base there, and the numbers of these bases. */
  readonly stated: IStated;
  /** Bodies whose roots are carried rigidly by a holding relation included in `order.parts`. */
  readonly carried?: ReadonlySet<number>;
  readonly bases: readonly number[];
  /** What a departure costs on the rigs that were weighed before. */
  readonly weights?: Pick<ReadonlyMap<IAutoMovieResolvedRig, IRigWeight>, "get">;
  /** Frames that belong to another movement than this one. */
  readonly tracks: NonNullable<AutoMovieKinematicsPoseSolve.IProps["tracks"]>;
}
