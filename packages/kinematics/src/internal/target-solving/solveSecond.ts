import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedOrder,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMoviePhysicsClearanceReading } from "@automovie/physics";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { isRolled } from "../contact-resting/isRolled";
import { rolledAt } from "../contact-resting/rolledAt";
import { activeAt } from "../frame-moving/activeAt";
import { readPose } from "../frame-moving/readPose";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { bodyOfLink } from "../frame-owners/bodyOfLink";
import { followDelays } from "../frame-owners/followDelays";
import type { ILocked } from "../joint-keeping/ILocked";
import type { IStated } from "../joint-keeping/IStated";
import type { followTies } from "../joint-keeping/followTies";
import { holdLocks } from "../joint-keeping/holdLocks";
import { isRated } from "../joint-keeping/isRated";
import { standLocked } from "../joint-keeping/standLocked";
import { tiedAt } from "../joint-keeping/tiedAt";
import { statementMoments } from "../least-work/statementMoments";
import type { ITimed } from "../leg-solving/ITimed";
import { basesAt } from "../root-carrying/basesAt";
import type { IRateBound } from "../schedule-setting/IRateBound";
import { borderSpeed } from "../schedule-setting/borderSpeed";
import { countsOnSide } from "../schedule-setting/countsOnSide";
import { orderSeconds } from "../schedule-setting/orderSeconds";
import { heldFrames } from "../solve-order/heldFrames";
import { holdOf } from "../solve-order/holdOf";
import { prepareLeaders } from "../solve-order/prepareLeaders";
import type { prepareSolvePlan } from "../solve-order/prepareSolvePlan";
import { rigTies } from "../solve-order/rigTies";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import { solvedPrefix } from "../span-correcting/solvedPrefix";
import type { IBodyHolder } from "../staging-reading/IBodyHolder";
import { waysAt } from "../way-playing/waysAt";
import type { IPoseSolids } from "./IPoseSolids";
import type { RepeatsAnswer } from "./RepeatsAnswer";
import { approachOf } from "./approachOf";
import { clearEntry } from "./clearEntry";
import { followBearers } from "./followBearers";
import { listHung } from "./listHung";
import { openOwnMoment } from "./openOwnMoment";
import { partLeaders } from "./partLeaders";
import { prepareCarriedMoves } from "./prepareCarriedMoves";
import { proveTargets } from "./proveTargets";
import { solidsAt } from "./solidsAt";
import { solveMoment } from "./solveMoment";

/**
 * Solve everything that holds at one second, near a movement that is there.
 *
 * Statements that end there and statements that begin there count together, so one pose
 * serves both and nothing jumps.
 *
 * A coordinate that rolling or a stated rate moves there is none of the unknowns, and a round side
 * is asked for no more slip than it has already. One that is locked there stands at its value. What a
 * coupling remembers comes from the movement before the second.
 *
 * What a statement reads with a delay comes from `pieces`, where whoever leads is finished.
 *
 * With `rated` the places stay those of `near`, and only the rates are found that serve one side or both.
 *
 * @param pieces The movement that the answer departs from as little as it can.
 * @param solved Seconds that were solved before and that a statement may read.
 */
export function solveSecond(
  timed: ITimed,
  props: {
    readonly unit: string;
    /** The current span's declaration and dependency order, if it is solving several knots. */
    readonly plan?: ReturnType<typeof prepareSolvePlan>;
    readonly second: number;
    readonly pieces: readonly IAutoMovieResolvedPieces[];
    /** What may move. */
    readonly open: readonly IAutoMovieResolvedPart.IUnknown[];
    /** Which freedoms the movement states. The comfort of the rig decides any other. */
    readonly stated: IStated;
    readonly solved: readonly ISolvedKnot[];
    /** A shared first-match lookup when several solves read the same prefix. */
    readonly solvedAt?: ReturnType<typeof solvedPrefix>["solvedAt"];
    /** Statements whose answer is needed, when what has nothing to do with them may wait. */
    readonly needed?: readonly number[];
    readonly near?: IAutoMovieResolvedPose;
    readonly guess?: IAutoMovieResolvedPose;
    /** Whether `guess` is the settled answer to the same statements at this second, so that every freedom begins there. */
    readonly isAnswer?: boolean;
    /** The solved neighbours of an interior knot, for the speeds of its joints. */
    readonly reach?: AutoMovieKinematicsPoseSolve.IReach;
    readonly masses?: readonly AutoMovieKinematicsPoseSolve.IMassPlace[];
    readonly rates?: IRateBound;
    /** Tells which solids are kept apart in the movement. Absent, it is asked for this second alone. */
    readonly solids?: ReturnType<typeof solidsAt>;
    /** Cached locked-joint values for `pieces`. Absent, computed from `pieces`. */
    readonly locks?: readonly ILocked[];
    /** The stated couplings of `pieces`, followed for more seconds than this one. Absent, they are followed up to it. */
    readonly ties?: ReturnType<typeof followTies>;
    /** Gives the answer that a part got at an earlier target where its question is the same. */
    readonly repeats?: RepeatsAnswer;
    /**
     * The side whose rates alone are asked, for what counts on it, or `both` for the one rate that serves all.
     * Absent, the pose of the second is solved.
     */
    readonly rated?: AutoMovieCompilerSide | "both";
    /** Statements that ask nothing of the rates, as a stronger one has them. */
    readonly silent?: ReadonlySet<number>;
  },
): IAutoMovieStagingResult<ISolvedKnot> {
  const { reads, schedule } = timed;
  const { second, pieces } = props;
  const rated: AutoMovieCompilerSide | undefined = props.rated === "both"
    ? undefined
    : props.rated;
  const { seconds } = schedule;
  // A common rate has to serve both sides of an interior knot. At a body's
  // endpoints and on the separate solves of a break, only one side counts.
  const passes: ITimed["passes"] = {
    ...timed.passes,
    solvePose: (unit, request) => {
      if (rated !== undefined)
        return timed.passes.solvePose(unit, { ...request, rounds: 0 });
      if (props.rated === "both")
        return timed.passes.solvePose(unit, { ...request, passing: passingOf(request), rounds: 0 });
      const asked = approachContact(request);
      if (props.needed !== undefined) proveTargets(timed, asked, second);
      // A constant measure can ask the same question at both ends of a hold.
      // Keep the named moments in order and all input poses, including the
      // approach. Neither the side nor which bodies pass affects this solve.
      if (isConstantPose(asked)) {
        const body: number = asked.part.unknowns[0]!.body;
        return timed.passes.solvePose(
          `${asked.staging.staging.id}/constant/${asked.staging.bodies[body]!.id}`,
          {
            ...asked,
            ...orderSeconds({
              second: asked.seconds[0] ?? 0,
              seconds: asked.seconds,
            }),
            side: "right",
          },
        );
      }
      const passing: Int32Array = passingOf(asked);
      const solved = timed.passes.solvePose(unit, { ...asked, passing });
      if (props.needed === undefined || props.guess !== undefined ||
        !solved.success || solved.warnings?.length || solved.value.rounds === 0) return solved;
      const entry = clearEntry(timed, second, asked, solved.value.pose);
      if (entry === null) return solved;
      const retry = timed.passes.solvePose(`${unit}/entry`, { ...asked, near: entry, passing });
      return retry.success && !retry.warnings?.length &&
        retry.value.answers.every(({ outcome }) => outcome.type === "met") ? retry : solved;
    },
  };
  /** The bodies that are there on both sides of the second. */
  const passingOf = (
    { part }: AutoMovieKinematicsPoseSolve.IProps,
  ): Int32Array => Int32Array.from(
    part.unknowns.flatMap(({ body }) => {
      const { from, to } = timed.staging.bodies[body]!;
      return seconds[from]! < second && second < seconds[to]! ? [body] : [];
    }),
  );
  const bodies: readonly number[] = timed.staging.bodies.flatMap(
    ({ from, to }, body) =>
      seconds[from]! <= second && second <= seconds[to]! ? [body] : [],
  );
  const read = (
    at: number,
    side: AutoMovieCompilerSide,
  ): IAutoMovieStagingResult<IAutoMovieResolvedPose> =>
    readPose({
      passes,
      staging: timed.staging,
      pieces,
      bodies: timed.staging.bodies.keys(),
      second: at,
      side,
    });

  const side: AutoMovieCompilerSide = rated ??
    (second === seconds[1] ? "left" : "right");
  const present = activeAt(timed.staging, seconds, second);
  const counted: Int32Array = present.filter((statement) => props.silent?.has(statement) !== true &&
    (rated === undefined || countsOnSide(timed, statement, second, rated) ||
      borderSpeed(timed.staging.statements[statement]!, seconds, second, rated) !== null));
  // A relation ending alone sets the common rate with its arriving keys.
  // Keep reading the movement below from the right so rateSides can restore its jump.
  const arrives: boolean = rated === undefined && side === "right" &&
    counted.some((number) => timed.staging.statements[number]!.statement.type === "relation" &&
      !countsOnSide(timed, number, second, "right")) &&
    counted.every((number) => countsOnSide(timed, number, second, "left"));
  const followed: ITimed = followDelays(
    timed,
    pieces,
    counted,
    [
      second,
      ...Array.from(keptMoments(timed, counted), (moment) => seconds[moment]!),
    ],
    side,
  );
  const { staging, active } = openOwnMoment({
    staging: followed.staging,
    reads,
    seconds,
    second,
    active: counted,
  });
  const solvedAt = props.solvedAt ?? solvedPrefix(props.solved).solvedAt;
  const kept: AutoMovieKinematicsPoseSolve.IKept[] = [];
  const here = new Set<number>();
  for (const number of active)
    for (const { moment, of } of reads.statements[number]!.values)
      if (of.type === "frame" && seconds[moment] === second) here.add(moment);
  let left: IAutoMovieResolvedPose | undefined;
  for (const moment of keptMoments(timed, active)) {
    if (seconds[moment] === second) {
      if (!here.has(moment)) continue;
      if (left === undefined) {
        const before = read(second, "left");
        if (!before.success) return before;
        left = before.value;
      }
      kept.push({ moment, pose: left });
      continue;
    }
    const known: ISolvedKnot | undefined = solvedAt(seconds[moment]!);
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> =
      known === undefined
        ? read(seconds[moment]!, "left")
        : { success: true, value: known.pose };
    if (!pose.success) return pose;
    kept.push({ moment, pose: pose.value });
  }
  // A clearance restart must approach from the posture the motion actually
  // shows. Keep a solved opening when available, without solving it again.
  const held: number = kept.length;
  let keptIndex: Map<number, number> | undefined;
  let openings: Map<number, number> | undefined;
  if (props.solved.length > 0 || props.needed !== undefined)
    for (const number of active) {
      const resolved = staging.statements[number]!;
      const { statement } = resolved;
      if (
        statement.type !== "goal" ||
        statement.aim.type !== "measure" ||
        statement.aim.measure.type !== "clearance" ||
        statement.approach?.from === undefined
      ) continue;
      const approach = approachOf(resolved);
      const moment = approach?.from;
      if (moment === null || moment === undefined || seconds[moment]! >= second)
        continue;
      if (
        props.needed !== undefined &&
        approach?.own.length === 0 &&
        statement.aim.within.most !== undefined
      )
        (openings ??= new Map()).set(number, moment);
      keptIndex ??= new Map(kept.map(({ moment }, i) => [moment, i]));
      if (keptIndex.has(moment)) continue;
      const opening = solvedAt(seconds[moment]!);
      if (opening !== undefined) {
        keptIndex.set(moment, kept.length);
        kept.push({ moment, pose: opening.pose });
      }
    }

  const there: IAutoMovieStagingResult<IAutoMovieResolvedPose> =
    props.near === undefined
      ? read(second, side)
      : { success: true, value: props.near };
  if (!there.success) return there;
  const locked: readonly ILocked[] = (props.locks ?? holdLocks(timed, pieces)).filter(
    ({ interval: { start, end } }) => (rated === "right"
      ? start <= second && second < end
      : start < second && second <= end),
  );
  const near: IAutoMovieResolvedPose = standLocked(
    { bodies: there.value.bodies.filter(({ body }) => bodies.includes(body)) },
    locked,
  );
  const open: readonly IAutoMovieResolvedPart.IUnknown[] = props.open.map((
    one,
  ) => ({
    ...one,
    coordinates: one.coordinates.filter(
      (coordinate) =>
        !isRolled(timed, one.body, coordinate, second) && !isRated(timed, one.body, coordinate, second) &&
        !locked.some(({ body, coordinate: stands }) => body === one.body && stands === coordinate),
    ),
  }));
  const presentBodies: ReadonlySet<number> = new Set(
    near.bodies.map(({ body }) => body),
  );
  const { open: openForOrder, carried: carriedHolders } = expandCarriedOpen(
    staging,
    active,
    open,
    presentBodies,
    props.plan?.leaders ?? prepareLeaders,
  );
  const guessPose: IAutoMovieResolvedPose | null =
    props.guess === undefined ? null : standLocked(props.guess, locked);
  const solids: IPoseSolids | null = (
    props.solids ?? solidsAt(timed, pieces, [])
  )(second, side, openForOrder, carriedHolders.size ? new Set(carriedHolders.keys()) : undefined);
  const rows: Int32Array = carriedRows(
    passes,
    staging,
    reads,
    active,
    openForOrder,
    carriedHolders,
    solids,
    near,
    guessPose,
  );
  const coupledCarried: ReadonlySet<number> = new Set(
    [...carriedHolders].filter(([, { relation }]) => rows.includes(relation)).map(
      ([body]) => body,
    ),
  );
  const order: IAutoMovieStagingResult<IAutoMovieResolvedOrder> = (props.plan?.order ?? passes.orderSolve)(
    {
      staging,
      reads,
      active,
      open: openForOrder,
      rows,
      demand: timed.demand,
    },
  );
  if (!order.success) return order;
  const resolvedOrder: IAutoMovieResolvedOrder =
    rows.length === 0
      ? order.value
      : {
          ...order.value,
          parts: coupleCarriedParts(
            followed,
            order.value.parts,
            carriedHolders,
            rows,
            openForOrder,
          ),
        };
  // The curves between the targets are laid already, so only a target can have led a bearer away from its load.
  const begun: IAutoMovieResolvedPose = props.needed === undefined
    ? near
    : followBearers(timed, {
        passes,
        staging,
        reads,
        seconds,
        second,
        side,
        kept,
        pose: near,
        parts: resolvedOrder.parts,
      });
  const answer: IAutoMovieStagingResult<Omit<ISolvedKnot, "second">> = solveMoment(
    {
      passes,
      staging,
      reads,
      unit: props.unit,
      second,
      side: arrives ? "left" : side,
      seconds,
      order: props.needed === undefined
        ? resolvedOrder
        : {
            ...resolvedOrder,
            parts: neededParts(staging, resolvedOrder, props.needed),
          },
      near: begun,
      // A solve of the rates alone keeps every place, and a guess has its own. Between the targets the curves go on from them.
      ...(props.rated !== undefined || props.guess !== undefined ? {} : {
        hung: listHung(timed, second, begun, props.needed === undefined ? [] : props.solved),
      }),
      guess: guessPose,
      ...(props.reach === undefined ? {} : { reach: props.reach }),
      ...(guessPose === null || props.isAnswer !== true ? {} : { former: guessPose }),
      kept,
      ways: waysAt(timed.ways, second, side),
      rolled: rolledAt({ passes, staging, schedule, present }, pieces, second, side),
      tied: tiedAt({ passes, staging, reads, schedule, tracks: followed.tracks }, pieces, active, second, side, props.ties),
      masses: props.masses ?? [],
      solids,
      ...(props.rates === undefined ? {} : { rates: props.rates }),
      ...(props.repeats === undefined || props.rated !== undefined ? {} : { repeats: props.repeats }),
      stated: coupledCarried.size === 0
        ? props.stated
        : (body, freedom) => (freedom === "root" && coupledCarried.has(body) ? false : props.stated(body, freedom)),
      carried: coupledCarried,
      bases: basesAt(staging, seconds, second),
      ...(timed.weights && { weights: timed.weights }),
      tracks: followed.tracks,
    },
  );
  if (!answer.success) return answer;
  if (
    props.needed === undefined ||
    (kept.length === 0 &&
    openings === undefined)
  )
    return { success: true, value: { second, ...answer.value } };
  const sources = targetSources(
    timed,
    answer.value.asked,
    kept,
    held,
    openings,
    keptIndex,
  );
  return { success: true, value: { second, ...answer.value, ...sources } };
}

/**
 * Start a free approach on the side of its solved opening. A group of
 * contacts has to choose a common fold in the pose search instead.
 */
function approachContact(
  request: AutoMovieKinematicsPoseSolve.IProps,
): AutoMovieKinematicsPoseSolve.IProps {
  const { kept, habits, part, staging, near } = request;
  if (kept.length === 0 || habits.length === 0 || part.statements.length !== 1)
    return request;
  const resolved = staging.statements[part.statements[0]!]!;
  const { statement } = resolved;
  if (statement.type !== "goal" || statement.aim.type !== "measure" ||
    statement.aim.measure.type !== "clearance" || statement.aim.within.most === undefined) return request;
  const approach = approachOf(resolved);
  if (approach === null || approach.from === null || approach.own.length > 0)
    return request;
  const opening = kept.find(({ moment }) => moment === approach.from);
  if (opening === undefined) return request;
  const bodies = near.bodies.slice();
  let column: number = 0;
  for (const { body, root, coordinates } of part.unknowns) {
    if (root) column += 6;
    const origin = opening.pose.bodies.find((one) => one.body === body);
    const index: number = bodies.findIndex((one) => one.body === body);
    const current = bodies[index];
    if (origin !== undefined && current !== undefined) {
      const values: Float64Array = current.values.slice();
      for (const [i, coordinate] of coordinates.entries())
        if (habits.includes(column + i))
          values[coordinate] = origin.values[coordinate]!;
      bodies[index] = { ...current, values };
    }
    column += coordinates.length;
  }
  return { ...request, near: { bodies } };
}

/** Keep only poses read by the answered parts, without changing the question sent to the solver. */
function targetSources(
  { staging, reads }: ITimed,
  asked: readonly IAutoMovieResolvedPart[],
  kept: readonly AutoMovieKinematicsPoseSolve.IKept[],
  held: number,
  openings: ReadonlyMap<number, number> | undefined,
  keptIndex: ReadonlyMap<number, number> | undefined,
): Pick<ISolvedKnot, "kept" | "openings"> {
  const optional: Set<number> = new Set();
  const sources: Map<number, Set<number>> = new Map();
  const include = (moment: number, bodies: readonly number[]): void => {
    let used: Set<number> | undefined = sources.get(moment);
    if (used === undefined) sources.set(moment, (used = new Set()));
    for (const body of bodies) used.add(body);
  };
  for (const part of asked) {
    // A single contact starts from its opening. Coupled contacts use the
    // common opening to test a restart against the whole approach.
    let caps: Map<number, number> | undefined;
    for (const index of part.statements) {
      const { statement, frames, from } = staging.statements[index]!;
      const opening = openings?.get(index);
      if (opening !== undefined) {
        caps ??= new Map();
        const count = (caps.get(opening) ?? 0) + 1;
        caps.set(opening, count);
        if (part.statements.length === 1 || count === 2) {
          if ((keptIndex?.get(opening) ?? held) >= held) optional.add(opening);
          include(
            opening,
            part.unknowns.map(({ body }) => body),
          );
        }
      }
      const pair = (): readonly number[] => frames.slice(0, 2).flatMap(
        bodiesOfFrame,
      );
      if (statement.type === "relation" && statement.meet === "surfaces")
        include(from, pair());
      for (const { moment, of } of reads.statements[index]!.values)
        include(moment, of.type === "frame"
          ? heldFrames(frames[of.frame]!, moment).flatMap(bodiesOfFrame)
          : pair());
    }
  }
  const usedPoses = kept.flatMap(({ moment, pose }) => {
    const used: ReadonlySet<number> | undefined = sources.get(moment);
    if (used === undefined || used.size === 0) return [];
    return [
      {
        moment,
        pose: { bodies: pose.bodies.filter(({ body }) => used.has(body)) },
      },
    ];
  });
  return {
    ...(usedPoses.length > 0 ? { kept: usedPoses } : {}),
    ...(optional.size === 0 ? {} : {
      // Record availability at the time of the solve. A different name for
      // the same instant in the retained poses says nothing about it.
      openings: Array.from(optional, (moment) => ({
        moment, solved: keptIndex?.has(moment) === true,
      })),
    }),
  };
}

/** Only a hold can repeat its pose at both ends. Individual goals keep their own records. */
function isConstantPose(asked: AutoMovieKinematicsPoseSolve.IProps): boolean {
  return asked.rates === null &&
    asked.reach === null &&
    asked.masses.length === 0 &&
    !asked.tracks?.length &&
    asked.near.bodies.every(({ velocity, rates }) => velocity === null && rates === null) &&
    asked.staging.statements.every(({ statement, frames }) => {
      if (statement.type === "meeting") return true;
      if (
        statement.type !== "goal" || statement.when.type !== "interval" || statement.aim.type !== "measure"
      )
        return false;
      const { least, most } = statement.aim.within;
      return (least === undefined || typeof least === "number") &&
        (most === undefined || typeof most === "number") &&
        frames.every((frame) => frame.type === "fixed");
    });
}

/** Moments whose poses some statements read, each once. */
function keptMoments(
  { staging, reads }: ITimed,
  active: Int32Array,
): Iterable<number> {
  return new Set(
    Array.from(active).flatMap((number) =>
      statementMoments(staging.statements[number]!, reads.statements[number]!),
    ),
  );
}

/** The parts that some statements move, with those whose results they take. */
function neededParts(
  staging: ITimed["staging"],
  { parts, carried }: Pick<IAutoMovieResolvedOrder, "parts" | "carried">,
  statements: readonly number[],
): readonly IAutoMovieResolvedPart[] {
  const leaders: ReturnType<typeof partLeaders> = partLeaders(
    staging,
    parts,
    carried,
    statements,
  );
  const needed: Set<number> = new Set();
  const add = (number: number): void => {
    if (needed.has(number)) return;
    needed.add(number);
    parts[number]!.after.forEach(add);
  };
  for (const [number, own] of leaders.entries())
    if (own.length > 0) add(number);
  const kept: readonly number[] = [...parts.keys()].filter((number) =>
    needed.has(number),
  );
  const positions = new Map(kept.map((number, i) => [number, i]));
  return kept.map((number) => ({
    ...parts[number]!,
    after: parts[number]!.after.map((other) => positions.get(other)!),
  }));
}

/**
 * Include rigidly carried bodies in `open` for `orderSolve` whenever their carrier chain
 * reaches an open body, so `findCarried` reduces them instead of pinning their bearer.
 */
function expandCarriedOpen(
  staging: ITimed["staging"],
  active: Int32Array,
  open: readonly IAutoMovieResolvedPart.IUnknown[],
  presentBodies: ReadonlySet<number>,
  prepare: typeof prepareLeaders,
): {
  readonly open: readonly IAutoMovieResolvedPart.IUnknown[];
  readonly carried: ReadonlyMap<number, { readonly relation: number; readonly holder: IBodyHolder }>;
} {
  if (
    !active.some((one) => staging.statements[one]!.statement.type === "relation")
  )
    return { open, carried: new Map() };
  const { leaders, based } = prepare(staging, active);
  const openByBody: Map<number, IAutoMovieResolvedPart.IUnknown> = new Map(
    open.map((one) => [one.body, one]),
  );
  const candidates: Map<number, { readonly relation: number; readonly holder: IBodyHolder }> = new Map();
  for (let body: number = 0; body < staging.bodies.length; ++body) {
    const relation: number = leaders[body]!;
    if (
      relation < 0 ||
      based.has(body) ||
      staging.bodies[body]!.fixed ||
      !presentBodies.has(body)
    )
      continue;
    const existing: IAutoMovieResolvedPart.IUnknown | undefined = openByBody.get(
      body,
    );
    if (existing !== undefined && existing.coordinates.length > 0) continue;
    const holder: IBodyHolder | null = holdOf(
      staging.statements[relation]!,
      body,
    );
    if (holder === null) continue;
    candidates.set(body, { relation, holder });
  }
  if (candidates.size === 0) return { open, carried: new Map() };
  const hasOpenUnknown = (body: number): boolean => {
    const entry: IAutoMovieResolvedPart.IUnknown | undefined = openByBody.get(
      body,
    );
    return entry !== undefined && (entry.root || entry.coordinates.length > 0);
  };
  // Every candidate has at most one holder. Cache each path's result, including
  // a closed cycle, before the next candidate can lead back into the path.
  const reaches = new Map<number, boolean>();
  const reachesOpen = (body: number): boolean => {
    const path: number[] = [];
    let at = body;
    while (at >= 0 && !reaches.has(at)) {
      if (hasOpenUnknown(at)) {
        reaches.set(at, true);
        break;
      }
      const next = candidates.get(at);
      if (next === undefined) break;
      reaches.set(at, false);
      path.push(at);
      at = next.holder.holder;
    }
    const found = reaches.get(at) === true;
    if (found) for (const member of path) reaches.set(member, true);
    return found;
  };
  const carried: Map<number, { readonly relation: number; readonly holder: IBodyHolder }> = new Map();
  const added: IAutoMovieResolvedPart.IUnknown[] = [];
  for (const [body, info] of candidates) {
    if (!reachesOpen(body)) continue;
    carried.set(body, info);
    const existing: IAutoMovieResolvedPart.IUnknown | undefined = openByBody.get(
      body,
    );
    if (existing === undefined)
      added.push({ body, root: true, coordinates: new Int32Array(0) });
    else if (!existing.root) openByBody.set(body, { ...existing, root: true });
  }
  if (
    added.length === 0 &&
    open.every((one) => openByBody.get(one.body) === one)
  )
    return { open, carried };
  return {
    open: [...open.map((one) => openByBody.get(one.body)!), ...added],
    carried,
  };
}

/**
 * Keep a carrying relation in `solvePose` rows whenever another active statement lets its holders
 * move for the carried body, or a global clearance pair lies within clearance margin at `near` or
 * `guess` — except when the paired link rides rigidly inside the carrier's `holder.on` subtree
 * (e.g., fingers closing on a held object in the same hand), where moving `holder.on` or its
 * ancestors shifts both identically. Any other carried body follows its holder without a solve.
 */
function carriedRows(
  passes: ITimed["passes"],
  staging: ITimed["staging"],
  reads: ITimed["reads"],
  active: Int32Array,
  open: readonly IAutoMovieResolvedPart.IUnknown[],
  carried: ReadonlyMap<number, { readonly relation: number; readonly holder: IBodyHolder }>,
  solids: IPoseSolids | null,
  near: IAutoMovieResolvedPose,
  guess: IAutoMovieResolvedPose | null,
): Int32Array {
  if (carried.size === 0) return new Int32Array(0);
  const ridesOnBearerSubtree = (
    carriedBody: number,
    otherBody: number,
    otherLocalLink: number,
  ): boolean => {
    if (otherBody < 0 || otherLocalLink < 0) return false;
    const seen: Set<number> = new Set();
    let at: number = carriedBody;
    while (at >= 0 && !seen.has(at)) {
      seen.add(at);
      const info = carried.get(at);
      if (info === undefined) return false;
      const { holder: bearer, on: holderLink } = info.holder;
      if (bearer < 0) return false;
      if (otherBody === bearer) {
        const bearerLink = staging.bodies[bearer]!.rig.links[holderLink];
        if (bearerLink === undefined) return false;
        return otherLocalLink >= holderLink &&
          otherLocalLink <= bearerLink.last;
      }
      at = bearer;
    }
    return false;
  };
  const takesAlong = prepareCarriedMoves(staging, carried, open);
  const coupled: Set<number> = new Set();
  for (let i: number = 0; i < active.length; ++i) {
    const statement: number = active[i]!;
    const resolved = staging.statements[statement]!;
    if (resolved.rank === null && resolved.statement.type !== "coupling")
      continue;
    for (const { body } of reads.statements[statement]!.unknowns) {
      const info = carried.get(body);
      if (
        info !== undefined &&
        info.relation !== statement &&
        takesAlong(statement, body)
      )
        coupled.add(body);
    }
  }
  if (solids !== null && solids.solids.pairs.length > 0) {
    const { first } = solids;
    const globalCandidates: {
      readonly pair: AutoMoviePhysicsClearanceReading.IProps["pairs"][number];
      readonly a: number;
      readonly b: number;
      readonly coupleA: boolean;
      readonly coupleB: boolean;
    }[] = [];
    for (const { pair, statement } of solids.solids.pairs) {
      const a: number = bodyOfLink(first, pair.a);
      const b: number = bodyOfLink(first, pair.b);
      const aCarried: boolean = carried.has(a);
      const bCarried: boolean = carried.has(b);
      if (!aCarried && !bCarried) continue;
      const localA: number = a >= 0 ? pair.a - first[a]! : -1;
      const localB: number = b >= 0 ? pair.b - first[b]! : -1;
      const coupleA: boolean =
        aCarried && !ridesOnBearerSubtree(a, b, localB);
      const coupleB: boolean =
        bCarried && !ridesOnBearerSubtree(b, a, localA);
      if (!coupleA && !coupleB) continue;
      if (statement !== null) {
        if (coupleA && takesAlong(statement, a)) coupled.add(a);
        if (coupleB && takesAlong(statement, b)) coupled.add(b);
      } else {
        globalCandidates.push({ pair, a, b, coupleA, coupleB });
      }
    }
    if (globalCandidates.length > 0) {
      const unresolved = globalCandidates.filter(
        ({ a, b, coupleA, coupleB }) =>
          (coupleA && !coupled.has(a)) || (coupleB && !coupled.has(b)),
      );
      if (unresolved.length > 0) {
        const nearLimit: number =
          solids.solids.slack + 2 * staging.staging.tolerance.distance;
        const probes: readonly IAutoMovieResolvedPose[] =
          guess === null ? [near] : [near, guess];
        let remaining = unresolved;
        // Clearance readings use absolute link numbers. Keep the required
        // address space across probes and overwrite just the links read.
        const places = new Float64Array(7 * solids.solids.bodies.links.length);
        for (const probe of probes) {
          if (remaining.length === 0) break;
          const involved = new Map<number, Set<number>>();
          const include = (body: number, link: number): void => {
            if (body < 0) return;
            const links = involved.get(body);
            const local = link - first[body]!;
            if (links === undefined) involved.set(body, new Set([local]));
            else links.add(local);
          };
          for (const { a, b, pair } of remaining) {
            include(a, pair.a);
            include(b, pair.b);
          }
          const sweptBodies: Set<number> = new Set();
          for (const bodyPose of probe.bodies) {
            const { body } = bodyPose;
            const links = involved.get(body);
            if (links === undefined || sweptBodies.has(body)) continue;
            const start: number = first[body]!;
            if (start < 0) continue;
            const swept = passes.sweepTree({
              rig: staging.bodies[body]!.rig,
              pose: bodyPose,
              want: { links: Int32Array.from(links) },
            });
            if (!swept.success) continue;
            for (const link of links) {
              const at = 7 * link;
              places.set(
                swept.value.frames.subarray(at, at + 7),
                7 * start + at,
              );
            }
            sweptBodies.add(body);
          }
          const testable: typeof remaining = [];
          for (const candidate of remaining) {
            if (sweptBodies.has(candidate.a) && sweptBodies.has(candidate.b)) {
              testable.push(candidate);
            } else {
              // Conservatively couple if either solid body could not be placed for clearance reading.
              if (candidate.coupleA) coupled.add(candidate.a);
              if (candidate.coupleB) coupled.add(candidate.b);
            }
          }
          if (testable.length > 0) {
            const readings = AutoMoviePhysicsClearanceReading.read({
              bodies: solids.solids.bodies,
              places,
              pairs: testable.map(({ pair }) => pair),
              near: nearLimit,
            });
            for (let i: number = 0; i < testable.length; ++i) {
              const reading = readings.value[i] ?? null;
              const { pair, a, b, coupleA, coupleB } = testable[i]!;
              const cutoff: number = pair.gap + nearLimit;
              if (
                reading !== null &&
                (reading.exact ? reading.distance <= cutoff : reading.distance < cutoff)
              ) {
                if (coupleA) coupled.add(a);
                if (coupleB) coupled.add(b);
              }
            }
          }
          if (probe !== probes.at(-1))
            remaining = remaining.filter(({ a, b, coupleA, coupleB }) =>
              (coupleA && !coupled.has(a)) || (coupleB && !coupled.has(b)),
            );
        }
      }
    }
  }
  if (coupled.size === 0) return new Int32Array(0);
  const rows: Set<number> = new Set();
  for (const body of coupled) {
    const seen: Set<number> = new Set();
    let at: number = body;
    while (at >= 0 && !seen.has(at)) {
      seen.add(at);
      const info = carried.get(at);
      if (info === undefined) break;
      rows.add(info.relation);
      at = info.holder.holder;
    }
  }
  return Int32Array.from(rows).sort((a, b) => a - b);
}

/**
 * Couple each carried relation kept in `rows` with only its bearer's minimal open kinematic chain
 * (the ancestor links of `holder.on` plus any open rig-tied coordinates, and the bearer's root
 * only if open), merging only parts whose unknowns intersect that chain and condensing any induced
 * cycles to keep the part DAG topologically ordered.
 */
function coupleCarriedParts(
  { staging, reads, rigs }: ITimed,
  parts: readonly IAutoMovieResolvedPart[],
  carried: ReadonlyMap<
    number,
    { readonly relation: number; readonly holder: IBodyHolder }
  >,
  rows: Int32Array,
  open: readonly IAutoMovieResolvedPart.IUnknown[],
): readonly IAutoMovieResolvedPart[] {
  const n: number = parts.length;
  if (n === 0 || rows.length === 0) return parts;
  const openByBody: Map<number, IAutoMovieResolvedPart.IUnknown> = new Map(
    open
      .filter(({ root, coordinates }) => root || coordinates.length > 0)
      .map((one) => [one.body, one]),
  );
  const adj: Set<number>[] = Array.from(
    { length: n },
    (_, i) => new Set(parts[i]!.after),
  );
  const extraUnknowns: Map<number, IAutoMovieResolvedPart.IUnknown[]> = new Map();
  const { roots } = reads;
  const activeRows = new Set(rows);
  const partOf = new Map<number, number>();
  const partsOf = new Map<number, Map<number, IAutoMovieResolvedPart.IUnknown>>();
  for (const [i, part] of parts.entries()) {
    for (const number of part.statements)
      if (activeRows.has(number) && !partOf.has(number)) partOf.set(number, i);
    for (const own of part.unknowns) {
      let byPart = partsOf.get(own.body);
      if (byPart === undefined) partsOf.set(own.body, (byPart = new Map()));
      if (!byPart.has(i)) byPart.set(i, own);
    }
  }
  type Ties = ReadonlyMap<number, readonly (readonly number[])[]>;
  const tiesByBody = new Map<number, Ties>();
  const rigCoordTiesOf = (body: number): Ties => {
    const cached = tiesByBody.get(body);
    if (cached !== undefined) return cached;
    const base: number = roots[body]! + 1;
    const end: number = roots[body + 1]!;
    // A leg can bind a rig differently. Its own ties then replace the declared ones.
    const ties = rigs !== undefined && rigs[body] !== staging.bodies[body]!.rig
      ? rigTies(staging, roots, body)
      : reads.ties;
    const indexed = new Map<number, (readonly number[])[]>();
    for (const { unknowns } of ties) {
      if (unknowns.length < 2 || unknowns[0]! < base || unknowns[0]! >= end)
        continue;
      const tie = Array.from(unknowns, (one) => one - base);
      for (const coordinate of tie) {
        const list = indexed.get(coordinate);
        if (list === undefined) indexed.set(coordinate, [tie]);
        else list.push(tie);
      }
    }
    tiesByBody.set(body, indexed);
    return indexed;
  };
  let changed: boolean = false;

  for (const [, { relation, holder }] of carried) {
    const carriedPart = partOf.get(relation);
    if (carriedPart === undefined || holder.holder < 0) continue;
    const bearerOpen: IAutoMovieResolvedPart.IUnknown | undefined =
      openByBody.get(holder.holder);
    if (bearerOpen === undefined) continue;

    // Collect only the open coordinates on the ancestor link chain of `holder.on` (closed under
    // any open rig ties on `holder.holder`), leaving unrelated limbs of the bearer uncoupled.
    const bearerRig = staging.bodies[holder.holder]!.rig;
    const openCoordSet: Set<number> = new Set(bearerOpen.coordinates);
    const chainCoords: Set<number> = new Set();
    for (
      let link: number = holder.on;
      link > 0;
      link = bearerRig.links[link]!.parent
    ) {
      const info = bearerRig.links[link]!;
      for (let offset: number = 0; offset < info.count; ++offset) {
        const coord: number = info.first + offset;
        if (openCoordSet.has(coord)) chainCoords.add(coord);
      }
    }
    if (chainCoords.size > 0) {
      const coordTies = rigCoordTiesOf(holder.holder);
      if (coordTies.size > 0) {
        // A Set iterator visits newly added coordinates. Each tie opens its
        // other eligible coordinates once even when several ties form a loop.
        const used = new Set<readonly number[]>();
        for (const coordinate of chainCoords) {
          for (const tie of coordTies.get(coordinate) ?? []) {
            if (used.has(tie)) continue;
            used.add(tie);
            for (const c of tie) if (openCoordSet.has(c)) chainCoords.add(c);
          }
        }
      }
    }
    const chainRoot: boolean = bearerOpen.root;
    if (!chainRoot && chainCoords.size === 0) continue;

    const bearing = partsOf.get(holder.holder);
    for (const [i, own] of bearing ?? []) {
      const intersects: boolean =
        (chainRoot && own.root) ||
        own.coordinates.some((c) => chainCoords.has(c));
      if (!intersects) continue;
      if (i !== carriedPart) {
        adj[carriedPart]!.add(i);
        adj[i]!.add(carriedPart);
        changed = true;
      }
    }
    const carriedOwn = bearing?.get(carriedPart);
    let alreadyCovered: boolean =
      carriedOwn !== undefined && (!chainRoot || carriedOwn.root);
    if (alreadyCovered && carriedOwn !== undefined) {
      for (const c of chainCoords) {
        if (!carriedOwn.coordinates.includes(c)) {
          alreadyCovered = false;
          break;
        }
      }
    }
    if (!alreadyCovered) {
      const bearerChain: IAutoMovieResolvedPart.IUnknown = {
        body: holder.holder,
        root: chainRoot,
        coordinates: Int32Array.from([...chainCoords].sort((a, b) => a - b)),
      };
      const list = extraUnknowns.get(carriedPart) ?? [];
      list.push(bearerChain);
      extraUnknowns.set(carriedPart, list);
      changed = true;
    }
  }
  if (!changed) return parts;

  // Condense strongly connected components (Tarjan) on the directed dependency graph so merging
  // coupled parts always yields an acyclic, topologically ordered DAG.
  let nextIndex: number = 0;
  const indices: Int32Array = new Int32Array(n).fill(-1);
  const lowlink: Int32Array = new Int32Array(n);
  const onStack: Uint8Array = new Uint8Array(n);
  const stack: number[] = [];
  const compOf: Int32Array = new Int32Array(n).fill(-1);
  const components: number[][] = [];
  const visit = (v: number): void => {
    indices[v] = nextIndex;
    lowlink[v] = nextIndex;
    ++nextIndex;
    stack.push(v);
    onStack[v] = 1;
    for (const w of adj[v]!) {
      if (indices[w] === -1) {
        visit(w);
        if (lowlink[w]! < lowlink[v]!) lowlink[v] = lowlink[w]!;
      } else if (onStack[w] === 1) {
        if (indices[w]! < lowlink[v]!) lowlink[v] = indices[w]!;
      }
    }
    if (lowlink[v] === indices[v]) {
      const id: number = components.length;
      const members: number[] = [];
      for (;;) {
        const w: number = stack.pop()!;
        onStack[w] = 0;
        compOf[w] = id;
        members.push(w);
        if (w === v) break;
      }
      components.push(members.sort((a, b) => a - b));
    }
  };
  for (let i: number = 0; i < n; ++i) if (indices[i] === -1) visit(i);

  // Tarjan emits components in reverse topological order with respect to `after` edges (i.e. a
  // component's dependencies are emitted BEFORE the component itself), which is already valid
  // topological order where every `dep` in `after` satisfies `dep < index`.
  return components.map((members, compId): IAutoMovieResolvedPart => {
    const unknownMap: Map<number, { root: boolean; coords: Set<number> }> =
      new Map();
    const addUnknown = (u: IAutoMovieResolvedPart.IUnknown): void => {
      let entry = unknownMap.get(u.body);
      if (entry === undefined) {
        entry = { root: false, coords: new Set() };
        unknownMap.set(u.body, entry);
      }
      if (u.root) entry.root = true;
      for (let k: number = 0; k < u.coordinates.length; ++k)
        entry.coords.add(u.coordinates[k]!);
    };
    const stmtSet: Set<number> = new Set();
    const afterSet: Set<number> = new Set();
    for (const m of members) {
      const part = parts[m]!;
      for (const u of part.unknowns) addUnknown(u);
      const extras = extraUnknowns.get(m);
      if (extras !== undefined) for (const u of extras) addUnknown(u);
      for (let k: number = 0; k < part.statements.length; ++k)
        stmtSet.add(part.statements[k]!);
      for (const dep of part.after) {
        const depComp: number = compOf[dep]!;
        if (depComp !== compId) afterSet.add(depComp);
      }
    }
    return {
      unknowns: [...unknownMap.entries()]
        .sort(([a], [b]) => a - b)
        .map(([body, { root, coords }]) => ({
          body,
          root,
          coordinates: Int32Array.from([...coords].sort((a, b) => a - b)),
        })),
      statements: Int32Array.from([...stmtSet].sort((a, b) => a - b)),
      after: Int32Array.from([...afterSet].sort((a, b) => a - b)),
    };
  });
}
