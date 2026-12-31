import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryRotationVectorOperations,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieDirection,
  IAutoMovieResolvedOrder,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
} from "@automovie/interface";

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
import { couplingCoordinates } from "../least-work/couplingCoordinates";
import { placedRoot } from "../least-work/placedRoot";
import { statementMoments } from "../least-work/statementMoments";
import type { ITimed } from "../leg-solving/ITimed";
import { sameValue } from "../motion-measuring/sameValue";
import { findPieces } from "../pose-joining/findPieces";
import { MET } from "../pose-solve/MET";
import { meetsPose } from "../pose-solve/meetsPose";
import { RIG_SHARE } from "../pose-solve/RIG_SHARE";
import { basesAt } from "../root-carrying/basesAt";
import type { IRateBound } from "../schedule-setting/IRateBound";
import { borderSpeed } from "../schedule-setting/borderSpeed";
import { countsOnSide } from "../schedule-setting/countsOnSide";
import { orderSeconds } from "../schedule-setting/orderSeconds";
import { heldFrames } from "../solve-order/heldFrames";
import { holdOf } from "../solve-order/holdOf";
import { orderRings } from "../solve-order/orderRings";
import { prepareChainTies } from "../solve-order/prepareChainTies";
import { prepareLeaders } from "../solve-order/prepareLeaders";
import { prepareMassWriters } from "../solve-order/prepareMassWriters";
import type { prepareSolvePlan } from "../solve-order/prepareSolvePlan";
import { unknownNumbers } from "../solve-order/unknownNumbers";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import { solvedPrefix } from "../span-correcting/solvedPrefix";
import type { IBodyHolder } from "../staging-reading/IBodyHolder";
import { listUnknowns } from "../staging-reading/listUnknowns";
import { chooseTurn } from "../statement-measuring/chooseTurn";
import { waysAt } from "../way-playing/waysAt";
import type { IPoseSolids } from "./IPoseSolids";
import type { RepeatsAnswer } from "./RepeatsAnswer";
import { approachOf } from "./approachOf";
import { clearEntry } from "./clearEntry";
import { followBearers } from "./followBearers";
import { joinEnding } from "./joinEnding";
import { listHung } from "./listHung";
import { openOwnMoment } from "./openOwnMoment";
import { partLeaders } from "./partLeaders";
import { participantStatement } from "./participantStatement";
import { prepareCarriedMoves } from "./prepareCarriedMoves";
import { prepareTargetReader } from "./prepareTargetReader";
import { proveTargets } from "./proveTargets";
import { solidsAt } from "./solidsAt";
import { solveOnSupport } from "./solveOnSupport";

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
    /** All active statements before selecting one side or omitting silent rows. */
    readonly present?: Int32Array;
    /** The closed set of bodies shared by the targets of this step, in staging order. */
    readonly participants?: Int32Array | undefined;
    readonly second: number;
    readonly pieces: readonly IAutoMovieResolvedPieces[];
    /** Sided reader of precisely these pieces, shared by knots of one correction. */
    readonly framePieces?: Parameters<typeof readPose>[0]["framePieces"];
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
    /** Where joints that start at their rest were solved last, by body. A chain that is straight there keeps its side. */
    readonly stood?: ReadonlyMap<number, ReadonlyMap<number, number>>;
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
    /**
     * Called for each part that `near`, or the movement itself, does not give all it asks within `MET` of each
     * tolerance. With it nothing is searched and every place stays, so the second is only judged.
     */
    readonly probe?: () => void;
  },
): IAutoMovieStagingResult<ISolvedKnot> {
  const { reads, schedule } = timed;
  const { second, pieces } = props;
  const framePieces = props.framePieces ?? findPieces.reader(pieces);
  const rated: AutoMovieCompilerSide | undefined = props.rated === "both"
    ? undefined
    : props.rated;
  const { seconds } = schedule;
  // A common rate has to serve both sides of an interior knot. At a body's
  // endpoints and on the separate solves of a break, only one side counts.
  const passes: ITimed["passes"] = {
    ...timed.passes,
    solvePose: (unit, request) => {
      if (props.probe !== undefined) {
        if (!meetsPose(request, request.near, MET)) props.probe();
        return timed.passes.solvePose(unit, { ...request, rounds: 0 });
      }
      if (rated !== undefined)
        return timed.passes.solvePose(unit, { ...request, rounds: 0 });
      if (props.rated === "both")
        return timed.passes.solvePose(unit, { ...request, passing: passingOf(request), rounds: 0 });
      const approached = approachContact(request);
      // An approach that starts at its opening has its side from there, not from where the chain stood last.
      const asked = approached === request || props.guess !== undefined
        ? approached
        : { ...approached, guess: null };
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
      const retry = timed.passes.solvePose(`${unit}/entry`, { ...asked, near: entry, guess: null, passing });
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
  const alive = (body: number): boolean => {
    const { from, to } = timed.staging.bodies[body]!;
    return seconds[from]! <= second && second <= seconds[to]!;
  };
  const read = (
    at: number,
    side: AutoMovieCompilerSide,
  ): IAutoMovieStagingResult<IAutoMovieResolvedPose> =>
    readPose({
      passes,
      staging: timed.staging,
      pieces,
      framePieces,
      bodies: props.participants ?? timed.staging.bodies.keys(),
      second: at,
      side,
    });

  const side: AutoMovieCompilerSide = rated ??
    (second === seconds[1] ? "left" : "right");
  const all = props.present ?? (props.plan?.active ?? activeAt)(timed.staging, seconds, second);
  // A closed group contains every owner of a statement or none of them.
  // An unrelated contact must not select the tangent side or refresh a
  // held frame on a pose that intentionally omits that contact's owners.
  const present = props.participants
    ? all.filter(participantStatement(timed, props.participants))
    : all;
  const counted: Int32Array = present.filter((statement) => props.silent?.has(statement) !== true &&
    (rated === undefined || countsOnSide(timed, statement, second, rated) ||
      borderSpeed(timed.staging.statements[statement]!, seconds, second, rated) !== null));
  // A relation ending alone sets the common rate with its arriving keys.
  // Keep reading the movement below from the right so rateSides can restore its jump.
  const arrives: boolean = rated === undefined && side === "right" &&
    counted.some((number) => timed.staging.statements[number]!.statement.type === "relation" &&
      !countsOnSide(timed, number, second, "right")) &&
    counted.every((number) => countsOnSide(timed, number, second, "left"));
  const samples = [
    second,
    ...Array.from(keptMoments(timed, counted), (moment) => seconds[moment]!),
  ];
  // A hold can preview the next posture before answering its opening.
  // Include those pieces and wishes in the proof for the whole target.
  const { replay } = timed;
  if (replay?.through !== undefined)
    for (const at of samples)
      if (at > replay.through) replay.through = at;
  const followed: ITimed = followDelays(timed, pieces, counted, samples, side);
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
  let arrival: IAutoMovieResolvedPose | undefined;
  for (const moment of keptMoments(timed, active)) {
    if (seconds[moment] === second) {
      if (!here.has(moment)) continue;
      if (left === undefined) {
        const before = read(second, "left");
        if (!before.success) return before;
        left = before.value;
      }
      // When a contact renews its own anchor, the incoming hold has
      // already placed the link. The uncorrected movement below this
      // span can still include a root shift made to carry its mass.
      const incoming = continuingContact(timed, counted, second, moment);
      if (incoming && !arrival) {
        if (props.rated !== undefined) arrival = props.near ?? left;
        else {
          const { guess: _guess, isAnswer: _answer, repeats: _repeats, stood: _stood, ...rest } = props;
          const earlier = solveSecond(timed, {
            ...rest,
            unit: `${props.unit}/incoming`,
            near: left,
            needed: Array.from(counted).filter((index) => countsOnSide(timed, index, second, "left")),
            silent: new Set([...props.silent ?? [], ...Array.from(counted).filter((index) =>
              !countsOnSide(timed, index, second, "left"))]),
          });
          if (!earlier.success) return earlier;
          arrival = earlier.value.pose;
        }
      }
      kept.push({ moment, pose: incoming ? arrival! : left });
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
  let near: IAutoMovieResolvedPose = standLocked(
    { bodies: there.value.bodies.filter(({ body }) => alive(body)) },
    locked,
  );
  let lockedByBody: Map<number, Set<number>> | undefined;
  if (locked.length > 0) {
    lockedByBody = new Map();
    for (let i = 0; i < locked.length; ++i) {
      const { body, coordinate } = locked[i]!;
      let coords = lockedByBody.get(body);
      if (!coords) lockedByBody.set(body, (coords = new Set()));
      coords.add(coordinate);
    }
  }
  const open: readonly IAutoMovieResolvedPart.IUnknown[] = props.open.map((
    one,
  ) => {
    const bodyLocked = lockedByBody?.get(one.body);
    return {
      ...one,
      coordinates: one.coordinates.filter(
        (coordinate) =>
          !isRolled(timed, one.body, coordinate, second) && !isRated(timed, one.body, coordinate, second) &&
          !(bodyLocked?.has(coordinate) ?? false),
      ),
    };
  });
  const presentBodies: ReadonlySet<number> = new Set(
    near.bodies.map(({ body }) => body),
  );
  const bases = basesAt(staging, seconds, second);
  const { open: openForOrder, carried: carriedHolders } = expandCarriedOpen(
    staging,
    active,
    bases,
    open,
    presentBodies,
    props.plan?.leaders ?? prepareLeaders,
  );
  const guessPose: IAutoMovieResolvedPose | null =
    props.guess === undefined ? null : standLocked(props.guess, locked);
  const solidsOf: ReturnType<typeof solidsAt> = props.solids ?? solidsAt(timed, pieces, []);
  const solids: IPoseSolids | null = (rated === undefined ? joinEnding(timed, solidsOf) : solidsOf)(
    second,
    side,
    openForOrder,
    carriedHolders.size ? new Set(carriedHolders.keys()) : undefined,
    passes.tell,
    { staging: timed.staging, seconds, second, present },
  );
  // A lift can supply just the moving chains. A meeting or an implicit
  // margin may have selected other bodies after that pose was prepared.
  // Keep supplied roots and rates, and read only the missing opponents.
  if (props.near !== undefined && solids !== null && presentBodies.size < staging.bodies.length) {
    const missing: number[] = [];
    for (const body of staging.bodies.keys())
      if (solids.solids.first[body]! >= 0 && !presentBodies.has(body) && alive(body)) missing.push(body);
    if (missing.length > 0) {
      const others = readPose({ passes, staging, pieces, framePieces, bodies: missing, second, side });
      if (!others.success) return others;
      const placed = standLocked(others.value, locked);
      near = { bodies: [...near.bodies, ...placed.bodies] };
    }
  }
  const joinedMasses = props.masses?.filter(({ centre, edges }) =>
    edges.length > 0 || centre.some((value) => value !== null),
  ) ?? [];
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
    joinedMasses,
    props.plan?.carriedReader,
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
  for (const warning of order.warnings ?? []) passes.tell(warning);
  // Keep the full graph for loads carried by another body and for
  // contacts whose participating solids can change with the pose.
  const movesMass = joinedMasses.length && order.value.parts.length > 1 &&
    !rows.length && !carriedHolders.size && !order.value.carried.length &&
    solids === null && joinedMasses.every(({ bodies }) => bodies.length === 1)
    ? props.plan?.movesMass ?? prepareMassWriters(passes.weighRig)
    : undefined;
  const resolvedOrder: IAutoMovieResolvedOrder =
    rows.length === 0 && (joinedMasses.length === 0 || order.value.parts.length < 2)
      ? order.value
      : {
          ...order.value,
          parts: coupleParts(
            followed,
            order.value,
            carriedHolders,
            rows,
            openForOrder,
            joinedMasses,
            movesMass,
            props.plan?.chainTies,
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
  const solvedOrder: IAutoMovieResolvedOrder =
    props.needed !== undefined
      ? {
          ...resolvedOrder,
          parts: neededParts(staging, resolvedOrder, props.needed, joinedMasses, movesMass),
        }
      : (() => {
          const parts = rigLoopParts(
            followed,
            passes,
            openForOrder,
            resolvedOrder.parts,
            begun,
            props.rated !== undefined,
            props.plan?.chainTies,
          );
          return parts === resolvedOrder.parts ? resolvedOrder : { ...resolvedOrder, parts };
        })();
  const answer: IAutoMovieStagingResult<Omit<ISolvedKnot, "second">> = solveOnSupport(
    {
      passes,
      staging,
      reads,
      unit: props.unit,
      ...(timed.replay?.poses && { history: timed.replay.poses }),
      second,
      side: arrives ? "left" : side,
      seconds,
      order: solvedOrder,
      ...(props.plan && { keys: props.plan.keys }),
      near: begun,
      // A solve of the rates alone keeps every place, and a guess has its own. Between the targets the curves go on from them.
      ...(props.rated !== undefined || props.guess !== undefined ? {} : {
        hung: listHung(timed, second, begun, props.needed === undefined ? [] : props.solved),
      }),
      guess: guessPose,
      ...(props.stood === undefined ? {} : { stood: props.stood }),
      ...(props.reach === undefined ? {} : { reach: props.reach }),
      ...(guessPose === null || props.isAnswer !== true ? {} : { former: guessPose }),
      kept,
      ways: waysAt(timed.ways, second, side),
      rolled: rolledAt({ passes, staging, schedule, present }, pieces, second, side, props.plan?.placeRolling),
      tied: tiedAt({ passes, staging, reads, schedule, tracks: followed.tracks }, pieces, active, second, side, props.ties),
      masses: props.masses ?? [],
      ...(movesMass && { movesMass }),
      solids,
      ...(props.rates === undefined ? {} : { rates: props.rates }),
      ...(props.repeats === undefined || props.rated !== undefined ? {} : { repeats: props.repeats }),
      stated: coupledCarried.size === 0
        ? props.stated
        : (body, freedom) => (freedom === "root" && coupledCarried.has(body) ? false : props.stated(body, freedom)),
      carried: coupledCarried,
      bases,
      ...(timed.weights && { weights: timed.weights }),
      tracks: followed.tracks,
    },
    rows.length === 0 && props.needed !== undefined && props.rated === undefined &&
      order.value.parts.length > resolvedOrder.parts.length &&
      order.value.parts.every((part) => part.statements.some((number) => props.needed!.includes(number)))
      ? order.value
      : null,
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

/** A renewed frame contact reads the same site that the ending hold places. */
function continuingContact(timed: ITimed, active: Int32Array, second: number, moment: number): boolean {
  const { staging, schedule: { seconds } } = timed;
  return active.some((index) => {
    const { frames, statement, from } = staging.statements[index]!;
    if (statement.type !== "relation" || statement.meet !== "frames" || seconds[from] !== second ||
      countsOnSide(timed, index, second, "left")) return false;
    // Either end of a frame relation may be the pin. Only the other
    // end can supply the held reference to the same moving site.
    const site = frames[0]?.type === "fixed" ? frames[0] : frames[1];
    const reference = site === frames[0] ? frames[1] : frames[0];
    if (!reference || site?.type !== "fixed" || site.body < 0 ||
        !heldFrames(reference, moment).some((source) => source.type === "fixed" &&
          source.body === site.body && source.link === site.link && source.site === site.site &&
          sameValue(source.transform.position, site.transform.position))) return false;
    return active.some((prior) => {
      const before = staging.statements[prior]!;
      return before.statement.type === "relation" && before.statement.meet === "frames" &&
        seconds[before.from]! < second && !countsOnSide(timed, prior, second, "right") &&
        (sameValue(before.frames[0], site) || sameValue(before.frames[1], site));
    });
  });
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
  return asked.staging.statements.length > 0 &&
    asked.rates === null &&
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

/**
 * Emit minimal zero-statement pose parts for missed intrinsic rig loops whose open coordinates
 * are not already owned by an active statement part in `existing`.
 *
 * Uses `prepareChainTies` to group transitively coupled loops once, permits singleton open
 * followers, skips already-closed loops (position and, when rated/moving, velocity) so solved
 * planar/spherical rings stay untouched during unrelated corrections, and orders any loop part
 * before existing statement parts that read its coordinates.
 */
function rigLoopParts(
  timed: ITimed,
  passes: ITimed["passes"],
  open: readonly IAutoMovieResolvedPart.IUnknown[],
  existing: readonly IAutoMovieResolvedPart[],
  near: IAutoMovieResolvedPose,
  rated: boolean,
  chainTies?: ReturnType<typeof prepareChainTies>,
): readonly IAutoMovieResolvedPart[] {
  const { staging, reads } = timed;
  let owned: Map<number, Set<number>> | undefined;
  let extra: IAutoMovieResolvedPart[] | undefined;
  let ties: ReturnType<typeof prepareChainTies> | undefined = chainTies;
  const distTol: number = RIG_SHARE * staging.staging.tolerance.distance;
  const angTol: number = RIG_SHARE * staging.staging.tolerance.angle;
  const timeFloor: number = Math.max(staging.staging.tolerance.time, 0.01);
  const posRateTol: number = rated
    ? Math.min(distTol / timeFloor, Math.max(1e-6, distTol))
    : distTol / timeFloor;
  const angRateTol: number = rated
    ? Math.min(angTol / timeFloor, Math.max(1e-5, angTol))
    : angTol / timeFloor;

  for (const { body, coordinates } of open) {
    if (coordinates.length === 0) continue;
    const { rig } = staging.bodies[body]!;
    if (rig.couplings.length === 0) continue;
    let hasLoop: boolean = false;
    for (let i: number = 0; i < rig.couplings.length; ++i) {
      if (rig.couplings[i]!.type === "loop") {
        hasLoop = true;
        break;
      }
    }
    if (!hasLoop) continue;
    if (owned === undefined) {
      owned = new Map();
      for (const part of existing) {
        for (const one of part.unknowns) {
          let set = owned.get(one.body);
          if (set === undefined) owned.set(one.body, (set = new Set()));
          for (const coord of one.coordinates) set.add(coord);
        }
      }
    }
    const taken = owned.get(body);
    const openAll = new Set<number>(coordinates);
    const uncoveredOpen = new Set<number>();
    for (const coord of coordinates) {
      if (!taken?.has(coord)) uncoveredOpen.add(coord);
    }
    if (uncoveredOpen.size === 0) continue;

    const candidates: { readonly loop: IAutoMovieResolvedRig.ILoop; readonly uncovered: readonly number[] }[] = [];
    for (const coupling of rig.couplings) {
      if (coupling.type !== "loop") continue;
      const members = couplingCoordinates(rig, coupling);
      if (taken !== undefined && members.some((c) => taken.has(c))) continue;
      const uncovered: number[] = [];
      for (const c of members) if (uncoveredOpen.has(c)) uncovered.push(c);
      if (uncovered.length === 0) continue;
      candidates.push({ loop: coupling, uncovered });
    }
    if (candidates.length === 0) continue;

    // Check which candidate loops are actually missed at `near` so already-closed loops are untouched.
    const nearBody = near.bodies.find((one) => one.body === body);
    const missed: typeof candidates = filterMissedLoops(
      passes,
      rig,
      nearBody,
      candidates,
      distTol,
      angTol,
      posRateTol,
      angRateTol,
      rated,
    );
    if (missed.length === 0) continue;

    const groups: Set<number>[] = [];
    for (const { uncovered } of missed) {
      const component = new Set<number>(uncovered);
      ties ??= prepareChainTies();
      ties(timed, body, openAll, component);
      if (taken !== undefined) {
        let touchesOwned: boolean = false;
        for (const c of component) {
          if (taken.has(c)) {
            touchesOwned = true;
            break;
          }
        }
        if (touchesOwned) continue;
      }
      let target: Set<number> | undefined;
      for (let g: number = groups.length - 1; g >= 0; --g) {
        const group = groups[g]!;
        let overlaps: boolean = false;
        for (const c of component) {
          if (group.has(c)) {
            overlaps = true;
            break;
          }
        }
        if (!overlaps) continue;
        if (target === undefined) {
          target = group;
        } else {
          for (const c of group) target.add(c);
          groups.splice(g, 1);
        }
      }
      if (target === undefined) {
        groups.push(component);
      } else {
        for (const c of component) target.add(c);
      }
    }
    if (groups.length === 0) continue;
    extra ??= [];
    for (const group of groups) {
      extra.push({
        statements: new Int32Array(0),
        unknowns: [{
          body,
          root: false,
          coordinates: Int32Array.from([...group].sort((a, b) => a - b)),
        }],
        after: new Int32Array(0),
      });
    }
  }
  if (extra === undefined) return existing;
  if (existing.length === 0) return extra;

  // Order any intrinsic loop part before existing statement parts that read its coordinates.
  const producerOf = new Map<number, number>();
  for (let i: number = 0; i < extra.length; ++i) {
    for (const one of extra[i]!.unknowns) {
      const base: number = reads.roots[one.body]! + 1;
      for (const coord of one.coordinates) producerOf.set(base + coord, i);
    }
  }
  let hasConsumer: boolean = false;
  const consumers: (Set<number> | undefined)[] = new Array<Set<number> | undefined>(existing.length);
  for (let p: number = 0; p < existing.length; ++p) {
    for (const s of existing[p]!.statements) {
      for (const input of reads.statements[s]!.reads) {
        const prod: number | undefined = producerOf.get(input);
        if (prod !== undefined) {
          hasConsumer = true;
          let dependencies: Set<number> | undefined = consumers[p];
          if (dependencies === undefined) {
            dependencies = new Set<number>();
            consumers[p] = dependencies;
          }
          dependencies.add(prod);
        }
      }
    }
  }
  if (!hasConsumer) return [...existing, ...extra];
  const shift: number = extra.length;
  return [
    ...extra,
    ...existing.map((part, p): IAutoMovieResolvedPart => {
      const deps: Set<number> = new Set<number>();
      for (const dep of part.after) deps.add(dep + shift);
      for (const prod of consumers[p] ?? []) deps.add(prod);
      return { ...part, after: Int32Array.from([...deps].sort((a, b) => a - b)) };
    }),
  ];
}

function filterMissedLoops<Item extends { readonly loop: IAutoMovieResolvedRig.ILoop }>(
  passes: ITimed["passes"],
  rig: IAutoMovieResolvedRig,
  nearBody: IAutoMovieResolvedPose.IBody | undefined,
  candidates: readonly Item[],
  distTol: number,
  angTol: number,
  posRateTol: number,
  angRateTol: number,
  rated: boolean,
): Item[] {
  if (nearBody === undefined) return [...candidates];
  const linkSet: Set<number> = new Set<number>();
  for (const { loop } of candidates) {
    linkSet.add(loop.a.link);
    linkSet.add(loop.b.link);
  }
  const links: Int32Array = Int32Array.from(linkSet);
  const linkSlot = new Map<number, number>();
  for (let i: number = 0; i < links.length; ++i) linkSlot.set(links[i]!, i);
  const checkRates: boolean = nearBody.rates !== null;
  const swept = passes.sweepTree({
    rig,
    pose: nearBody,
    want: { links, ...(checkRates ? { derivatives: links } : {}) },
  });
  if (!swept.success) return [...candidates];
  const { frames, derivatives } = swept.value;
  const { turnVector, multiplyTurns } = AutoMovieGeometryRotationVectorOperations;
  const radPerDeg: number = AutoMovieGeometryMath.radians(1);
  const degPerRad: number = 180 / Math.PI;
  const columns: number = 6 + rig.coordinates.length;
  const back: Float64Array = new Float64Array(4);
  const relPos: Float64Array = new Float64Array(3);
  const relTurn: Float64Array = new Float64Array(4);
  const relVel: Float64Array = new Float64Array(3);
  const relAngVel: Float64Array = new Float64Array(3);

  const linkOf = (link: number): IAutoMovieRigidTransform => {
    const off: number = 7 * link;
    return {
      position: { x: frames[off]!, y: frames[off + 1]!, z: frames[off + 2]! },
      rotation: { x: frames[off + 3]!, y: frames[off + 4]!, z: frames[off + 5]!, w: frames[off + 6]! },
    };
  };
  const checkDirection = (
    stated: IAutoMovieDirection | undefined,
    actual: number,
    tol: number,
  ): { readonly missed: boolean; readonly held: boolean } => {
    if (stated === undefined) return { missed: Math.abs(actual) > tol, held: true };
    if (stated.type === "open") return { missed: false, held: false };
    if (stated.type === "held") {
      if (typeof stated.value !== "number") return { missed: true, held: true };
      return { missed: Math.abs(actual - stated.value) > tol, held: true };
    }
    if (stated.type === "bounded") {
      const least = stated.least === undefined ? -Infinity : typeof stated.least === "number" ? stated.least : null;
      const most = stated.most === undefined ? Infinity : typeof stated.most === "number" ? stated.most : null;
      if (least === null || most === null) return { missed: true, held: true };
      return { missed: actual < least - tol || actual > most + tol, held: least === most };
    }
    return { missed: true, held: true };
  };
  const siteTwist = (
    link: number,
    sitePos: IAutoMovieRigidTransform["position"],
    linkPos: IAutoMovieRigidTransform["position"],
    rates: Float64Array,
  ): readonly [number, number, number, number, number, number] => {
    const table: Float64Array = derivatives![linkSlot.get(link)!]!;
    let vx: number = 0;
    let vy: number = 0;
    let vz: number = 0;
    let wx: number = 0;
    let wy: number = 0;
    let wz: number = 0;
    for (let c: number = 0; c < rig.coordinates.length; ++c) {
      const r: number = rates[c]!;
      if (r === 0) continue;
      const col: number = 6 + c;
      vx += r * table[col]!;
      vy += r * table[columns + col]!;
      vz += r * table[2 * columns + col]!;
      wx += r * radPerDeg * table[3 * columns + col]!;
      wy += r * radPerDeg * table[4 * columns + col]!;
      wz += r * radPerDeg * table[5 * columns + col]!;
    }
    const ox: number = sitePos.x - linkPos.x;
    const oy: number = sitePos.y - linkPos.y;
    const oz: number = sitePos.z - linkPos.z;
    return [
      vx + (wy * oz - wz * oy),
      vy + (wz * ox - wx * oz),
      vz + (wx * oy - wy * ox),
      wx,
      wy,
      wz,
    ];
  };

  const missed: Item[] = [];
  for (const item of candidates) {
    const { a, b, hold } = item.loop;
    const linkA = linkOf(a.link);
    const linkB = linkOf(b.link);
    const frameA = AutoMovieGeometryRigidTransform.prepareCompose(linkA)(a.transform);
    const frameB = AutoMovieGeometryRigidTransform.prepareCompose(linkB)(b.transform);
    back[0] = -frameA.rotation.x;
    back[1] = -frameA.rotation.y;
    back[2] = -frameA.rotation.z;
    back[3] = frameA.rotation.w;
    const px: number = frameB.position.x - frameA.position.x;
    const py: number = frameB.position.y - frameA.position.y;
    const pz: number = frameB.position.z - frameA.position.z;
    turnVector(back, 0, px, py, pz, relPos, 0);
    multiplyTurns(back, 0, [frameB.rotation.x, frameB.rotation.y, frameB.rotation.z, frameB.rotation.w], 0, relTurn, 0);
    const rotRad = chooseTurn(relTurn, null);
    const posChecks = [
      checkDirection(hold.x, relPos[0]!, distTol),
      checkDirection(hold.y, relPos[1]!, distTol),
      checkDirection(hold.z, relPos[2]!, distTol),
    ] as const;
    const angChecks = [
      checkDirection(hold.turnX, rotRad[0]! * degPerRad, angTol),
      checkDirection(hold.turnY, rotRad[1]! * degPerRad, angTol),
      checkDirection(hold.turnZ, rotRad[2]! * degPerRad, angTol),
    ] as const;
    if (posChecks.some((c) => c.missed) || angChecks.some((c) => c.missed)) {
      missed.push(item);
      continue;
    }
    if (rated && nearBody.rates === null) {
      missed.push(item);
      continue;
    }
    if (checkRates && derivatives !== undefined && nearBody.rates !== null) {
      const [vax, vay, vaz, wax, way, waz] = siteTwist(a.link, frameA.position, linkA.position, nearBody.rates);
      const [vbx, vby, vbz, wbx, wby, wbz] = siteTwist(b.link, frameB.position, linkB.position, nearBody.rates);
      turnVector(
        back,
        0,
        vbx - vax - (way * pz - waz * py),
        vby - vay - (waz * px - wax * pz),
        vbz - vaz - (wax * py - way * px),
        relVel,
        0,
      );
      turnVector(back, 0, (wbx - wax) * degPerRad, (wby - way) * degPerRad, (wbz - waz) * degPerRad, relAngVel, 0);
      let rateMissed: boolean = false;
      for (let i: number = 0; i < 3; ++i) {
        if (posChecks[i]!.held && Math.abs(relVel[i]!) > posRateTol) rateMissed = true;
        if (angChecks[i]!.held && Math.abs(relAngVel[i]!) > angRateTol) rateMissed = true;
      }
      if (rateMissed) missed.push(item);
    }
  }
  return missed;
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
  masses: readonly AutoMovieKinematicsPoseSolve.IMassPlace[],
  movesMass?: ReturnType<typeof prepareMassWriters>,
): readonly IAutoMovieResolvedPart[] {
  const leaders: ReturnType<typeof partLeaders> = partLeaders(
    staging,
    parts,
    carried,
    statements,
  );
  const needed: Set<number> = new Set();
  for (const [number, own] of leaders.entries())
    if (own.length > 0) needed.add(number);
  if (needed.size === parts.length) return parts;
  if (needed.size === 0) return [];
  // Re-solving an ancestor can disturb a satisfied pin on any follower.
  // Visit each edge in both directions, even for a newly needed mass writer.
  const followers: number[][] = [];
  for (const [index, part] of parts.entries())
    for (const before of part.after) (followers[before] ??= []).push(index);
  // A requested limb may leave the centre unchanged. Its body's actual
  // writer still has to answer the mass row, along with its dependencies.
  const owners: Map<number, number> | undefined = movesMass && masses.length ? new Map() : undefined;
  if (movesMass && owners) {
    const weighted = new Set<number>();
    for (const { bodies } of masses)
      for (const body of bodies) weighted.add(body);
    for (const [index, part] of parts.entries())
      for (const one of part.unknowns)
        if (weighted.has(one.body) &&
          movesMass(staging.bodies[one.body]!.rig, one)) owners.set(one.body, index);
  }
  for (const index of needed) {
    for (const before of parts[index]!.after) needed.add(before);
    for (const next of followers[index] ?? []) needed.add(next);
    if (owners)
      for (const { body } of parts[index]!.unknowns) {
        const owner = owners.get(body);
        if (owner !== undefined) needed.add(owner);
      }
    if (needed.size === parts.length) return parts;
  }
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
  bases: readonly number[],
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
  // Bases are absent from the active pose rows. Reaching an open bearer
  // cannot give its load permission to overwrite a placed root.
  const placed = new Set<number>();
  for (const number of bases) {
    const body = placedRoot(staging.statements[number]!);
    if (body !== null) placed.add(body);
  }
  for (const number of active) {
    const body = placedRoot(staging.statements[number]!);
    if (body !== null) placed.add(body);
  }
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
    if (!existing?.root && placed.has(body)) continue;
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
 * move for the carried body, a common mass moves with it, or a global clearance pair lies within clearance margin at `near` or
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
  masses: readonly AutoMovieKinematicsPoseSolve.IMassPlace[],
  carriedReader: ReturnType<typeof prepareTargetReader> | undefined,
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
  const { takesAlong, moves } = prepareCarriedMoves(staging, reads.roots, carried, open);
  const coupled: Set<number> = new Set();
  for (const { bodies } of masses)
    for (const body of bodies)
      if (carried.has(body) && moves(body)) coupled.add(body);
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
      readonly row: IPoseSolids["solids"]["pairs"][number];
      readonly a: number;
      readonly b: number;
      readonly coupleA: boolean;
      readonly coupleB: boolean;
    }[] = [];
    for (const row of solids.solids.pairs) {
      const { pair, statement } = row;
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
        globalCandidates.push({ row, a, b, coupleA, coupleB });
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
        const reader = (carriedReader ?? prepareTargetReader())({
          ...solids.solids, pairs: unresolved.map(({ row }) => row),
        });
        let remaining = unresolved.map((_, index) => index);
        // Clearance readings use absolute link numbers. Keep the required
        // address space across probes and overwrite just the links read.
        const places = new Float64Array(reader.width);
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
          for (const index of remaining) {
            const { a, b, row: { pair } } = unresolved[index]!;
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
            let complete = true;
            for (const link of links) {
              if (link < 0 || 7 * (link + 1) > swept.value.frames.length) {
                complete = false;
                break;
              }
              const at = 7 * link;
              places.set(
                swept.value.frames.subarray(at, at + 7),
                7 * start + at,
              );
            }
            if (complete) sweptBodies.add(body);
          }
          const testable: typeof remaining = [];
          for (const index of remaining) {
            const candidate = unresolved[index]!;
            if (sweptBodies.has(candidate.a) && sweptBodies.has(candidate.b)) {
              testable.push(index);
            } else {
              // Conservatively couple if either solid body could not be placed for clearance reading.
              if (candidate.coupleA) coupled.add(candidate.a);
              if (candidate.coupleB) coupled.add(candidate.b);
            }
          }
          if (testable.length > 0) {
            const readings = reader.read(places, nearLimit, testable);
            for (let i: number = 0; i < testable.length; ++i) {
              const reading = readings.value[i] ?? null;
              const { row: { pair }, a, b, coupleA, coupleB } = unresolved[testable[i]!]!;
              const cutoff: number = pair.gap + nearLimit;
              if (
                reading !== null &&
                (reading.exact ? reading.near <= cutoff : reading.near < cutoff)
              ) {
                if (coupleA) coupled.add(a);
                if (coupleB) coupled.add(b);
              }
            }
          }
          if (probe !== probes.at(-1))
            remaining = remaining.filter((index) => {
              const { a, b, coupleA, coupleB } = unresolved[index]!;
              return (coupleA && !coupled.has(a)) || (coupleB && !coupled.has(b));
            });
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
 * only if open). All writers of a common centre or support edge must also share one solve.
 * Condense the resulting cycles before selecting the parts needed at this second.
 */
function coupleParts(
  timed: ITimed,
  { parts, carried: remaining }: IAutoMovieResolvedOrder,
  carried: ReadonlyMap<
    number,
    { readonly relation: number; readonly holder: IBodyHolder }
  >,
  rows: Int32Array,
  open: readonly IAutoMovieResolvedPart.IUnknown[],
  masses: readonly AutoMovieKinematicsPoseSolve.IMassPlace[],
  movesMass: ReturnType<typeof prepareMassWriters> | undefined,
  chainTies?: ReturnType<typeof prepareChainTies>,
): readonly IAutoMovieResolvedPart[] {
  const { staging, reads } = timed;
  const n: number = parts.length;
  if (n === 0) return parts;
  const openByBody = new Map<number, IAutoMovieResolvedPart.IUnknown>();
  // Keep the prepared order intact. Most mass rows touch just one part.
  const added = new Map<number, Set<number>>();
  const requirePart = (reader: number, writer: number): void => {
    let inputs = added.get(reader);
    if (!inputs) added.set(reader, inputs = new Set(parts[reader]!.after));
    inputs.add(writer);
  };
  const join = (a: number, b: number): void => {
    requirePart(a, b);
    requirePart(b, a);
  };
  const extraUnknowns: Map<number, IAutoMovieResolvedPart.IUnknown[]> = new Map();
  const owner = new Map<number, number>();
  const opened = new Set<number>();
  const { roots } = reads;
  const activeRows = new Set(rows);
  const partOf = new Map<number, number>();
  if (rows.length > 0) {
    for (const one of open)
      if (one.root || one.coordinates.length > 0) openByBody.set(one.body, one);
    for (const [i, part] of parts.entries()) {
      for (const number of part.statements)
        if (activeRows.has(number)) partOf.set(number, i);
      for (const own of part.unknowns)
        for (const number of unknownNumbers(roots, own)) owner.set(number, i);
    }
  }
  // A link may hold several loads. They share the same open chain
  // for this question, including any branches reached through rig ties.
  const bearers = partOf.size > 1 ? new Map<number, {
    readonly open: ReadonlySet<number>;
    readonly links: Map<number, IAutoMovieResolvedPart.IUnknown>;
  }>() : undefined;
  const attachment = (
    bearer: IAutoMovieResolvedPart.IUnknown,
    on: number,
  ): IAutoMovieResolvedPart.IUnknown => {
    const { body, root, coordinates } = bearer;
    if (coordinates.length === 0) return bearer;
    const known = bearers?.get(body);
    const prior = known?.links.get(on);
    if (prior !== undefined) return prior;
    const free = known?.open ?? new Set(coordinates);
    const bearerRig = staging.bodies[body]!.rig;
    const chainCoords: Set<number> = new Set();
    for (
      let link: number = on;
      link > 0;
      link = bearerRig.links[link]!.parent
    ) {
      const info = bearerRig.links[link]!;
      for (let offset: number = 0; offset < info.count; ++offset) {
        const coord: number = info.first + offset;
        if (free.has(coord)) chainCoords.add(coord);
      }
    }
    if (chainCoords.size > 0) {
      chainTies ??= prepareChainTies();
      chainTies(timed, body, free, chainCoords);
    }
    const chain = { body, root, coordinates: Int32Array.from(chainCoords) };
    if (known) known.links.set(on, chain);
    else bearers?.set(body, { open: free, links: new Map([[on, chain]]) });
    return chain;
  };
  for (const { relation, holder } of carried.values()) {
    const carriedPart = partOf.get(relation);
    if (carriedPart === undefined || holder.holder < 0) continue;
    const bearerOpen = openByBody.get(holder.holder);
    if (bearerOpen === undefined) continue;
    const bearerChain = attachment(bearerOpen, holder.on);
    if (!bearerChain.root && bearerChain.coordinates.length === 0) continue;

    // Two loads can open the same axis even when no earlier part wrote it.
    // Register its first writer before inspecting the next carrying chain.
    let adds: boolean = false;
    for (const number of unknownNumbers(roots, bearerChain)) {
      const other = owner.get(number);
      if (other === carriedPart) continue;
      if (other === undefined) {
        owner.set(number, carriedPart);
        opened.add(number);
        adds = true;
      } else join(carriedPart, other);
    }
    if (adds) {
      const list = extraUnknowns.get(carriedPart) ?? [];
      list.push(bearerChain);
      extraUnknowns.set(carriedPart, list);
    }
  }
  if (masses.length > 0 && n > 1) {
    // A mass row measures exactly the named bodies. Keeping a carried root
    // above makes its holder a writer without adding the holder's mass.
    const writers = new Map<number, Set<number>>();
    for (const [i, part] of parts.entries()) {
      const add = (one: IAutoMovieResolvedPart.IUnknown): void => {
        const { body } = one;
        if (movesMass && !movesMass(staging.bodies[body]!.rig, one)) return;
        const set = writers.get(body);
        if (set) set.add(i);
        else writers.set(body, new Set([i]));
      };
      part.unknowns.forEach(add);
      extraUnknowns.get(i)?.forEach(add);
    }
    for (const { bodies } of masses) {
      let first: number | undefined;
      for (const body of bodies)
        for (const writer of writers.get(body) ?? []) {
          first ??= writer;
          if (first !== writer) join(first, writer);
        }
    }
  }
  if (added.size === 0 && opened.size === 0) return parts;

  // A newly opened axis may have been a fixed input of another part.
  // Follow a reduced load through the holders that remain after retaining
  // the rows. The statement by itself still names the load's root.
  if (opened.size > 0) {
    const reduced = new Map<number, { readonly holder: IBodyHolder }>();
    for (const { body, statement } of remaining) {
      const holder = holdOf(staging.statements[statement]!, body);
      if (holder) reduced.set(body, { holder });
    }
    let walking: ReturnType<typeof prepareCarriedMoves> | undefined;
    for (const [index, part] of parts.entries())
      for (const statement of part.statements) {
        const row = reads.statements[statement]!;
        let inputs: Iterable<number> = row.reads;
        if (reduced.size && row.unknowns.some(({ body, root }) => root && reduced.has(body))) {
          walking ??= prepareCarriedMoves(staging, roots, reduced, open);
          inputs = walking.reads(statement);
        }
        for (const number of inputs) {
          if (!opened.has(number)) continue;
          const producer = owner.get(number)!;
          if (producer !== index) requirePart(index, producer);
        }
      }
  }
  // The previous order included edges now inside a ring. Resolve new ties by
  // declaration order, independently of the order in which holders appeared.
  const order = [...parts.keys()].sort((a, b) =>
    parts[a]!.statements[0]! - parts[b]!.statements[0]!,
  );
  const position = new Int32Array(n);
  order.forEach((part, i) => { position[part] = i; });
  const needs = order.map((part) =>
    Array.from(added.get(part) ?? parts[part]!.after, (dep) => position[dep]!),
  );
  return orderRings(needs).map(({ members, after }): IAutoMovieResolvedPart => {
    if (members.length === 1) {
      const index = order[members[0]!]!;
      if (!extraUnknowns.has(index)) {
        const part = parts[index]!;
        return part.after.length === after.length && after.every((value, i) => part.after[i] === value)
          ? part
          : { ...part, after: Int32Array.from(after) };
      }
    }
    const unknowns = new Set<number>();
    const statements = new Set<number>();
    const add = (own: IAutoMovieResolvedPart.IUnknown): void => {
      for (const number of unknownNumbers(roots, own)) unknowns.add(number);
    };
    for (const slot of members) {
      const index = order[slot]!;
      const part = parts[index]!;
      part.unknowns.forEach(add);
      extraUnknowns.get(index)?.forEach(add);
      for (const number of part.statements) statements.add(number);
    }
    return {
      unknowns: listUnknowns(roots, unknowns),
      statements: Int32Array.from(statements).sort(),
      after: Int32Array.from(after),
    };
  });
}
