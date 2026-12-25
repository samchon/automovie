import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedOrder,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { isRolled } from "../contact-resting/isRolled";
import { rolledAt } from "../contact-resting/rolledAt";
import { activeAt } from "../frame-moving/activeAt";
import { readPose } from "../frame-moving/readPose";
import { followDelays } from "../frame-owners/followDelays";
import type { ILocked } from "../joint-keeping/ILocked";
import type { IStated } from "../joint-keeping/IStated";
import { holdLocks } from "../joint-keeping/holdLocks";
import { isRated } from "../joint-keeping/isRated";
import { standLocked } from "../joint-keeping/standLocked";
import { tiedAt } from "../joint-keeping/tiedAt";
import { statementMoments } from "../least-work/statementMoments";
import type { ITimed } from "../leg-solving/ITimed";
import { basesAt } from "../root-carrying/basesAt";
import type { IRateBound } from "../schedule-setting/IRateBound";
import { countsOnSide } from "../schedule-setting/countsOnSide";
import type { ILeadPart } from "../solve-order/ILeadPart";
import type { IRelationLead } from "../solve-order/IRelationLead";
import type { IRelationShareRow } from "../solve-order/IRelationShareRow";
import { findRootWays } from "../solve-order/findRootWays";
import { holdOf } from "../solve-order/holdOf";
import { readLeads } from "../solve-order/readLeads";
import { settleLeaders } from "../solve-order/settleLeaders";
import { wholeLeaders } from "../solve-order/wholeLeaders";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import type { IBodyHolder } from "../staging-reading/IBodyHolder";
import { waysAt } from "../way-playing/waysAt";
import type { IPoseSolids } from "./IPoseSolids";
import { openOwnMoment } from "./openOwnMoment";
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
 * With `rated` the places stay those of `near`, and only the rates are found that serve one side.
 *
 * @param pieces The movement that the answer departs from as little as it can.
 * @param solved Seconds that were solved before and that a statement may read.
 */
export function solveSecond(
  timed: ITimed,
  props: {
    readonly unit: string;
    readonly second: number;
    readonly pieces: readonly IAutoMovieResolvedPieces[];
    /** What may move. */
    readonly open: readonly IAutoMovieResolvedPart.IUnknown[];
    /** Which freedoms the movement states. The comfort of the rig decides any other. */
    readonly stated: IStated;
    readonly solved: readonly ISolvedKnot[];
    /** Statements whose answer is needed, when what has nothing to do with them may wait. */
    readonly needed?: readonly number[];
    readonly near?: IAutoMovieResolvedPose;
    readonly guess?: IAutoMovieResolvedPose;
    readonly masses?: readonly AutoMovieKinematicsPoseSolve.IMassPlace[];
    readonly rates?: IRateBound;
    /** Tells which solids are kept apart in the movement. Absent, it is asked for this second alone. */
    readonly solids?: ReturnType<typeof solidsAt>;
    /** Cached locked-joint values for `pieces`. Absent, computed from `pieces`. */
    readonly locks?: readonly ILocked[];
    /** The side whose rates alone are asked, for what counts on it. Absent, the pose of the second is solved. */
    readonly rated?: AutoMovieCompilerSide;
  },
): IAutoMovieStagingResult<ISolvedKnot> {
  const { reads, schedule } = timed;
  const { rated } = props;
  // Without a round the pose that is given stays, and its rates are found all the same.
  const passes: ITimed["passes"] = rated === undefined
    ? timed.passes
    : {
        ...timed.passes,
        solvePose: (unit, asked) =>
          timed.passes.solvePose(unit, { ...asked, rounds: 0 }),
      };
  const { second, pieces } = props;
  const { seconds } = schedule;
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
  const counted: Int32Array = Int32Array.from(
    activeAt(timed.staging, seconds, second),
  ).filter((statement) => rated === undefined || countsOnSide(timed, statement, second, rated));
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
  const kept: AutoMovieKinematicsPoseSolve.IKept[] = [];
  for (const moment of keptMoments(timed, active)) {
    if (seconds[moment] === second) continue;
    const known: ISolvedKnot | undefined = props.solved.find(
      (one) => one.second === seconds[moment],
    );
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> =
      known === undefined
        ? read(seconds[moment]!, "left")
        : { success: true, value: known.pose };
    if (!pose.success) return pose;
    kept.push({ moment, pose: pose.value });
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
  );
  const solids: IPoseSolids | null = (
    props.solids ?? solidsAt(timed, pieces, [])
  )(second, side, openForOrder);
  const rows: Int32Array = carriedRows(
    staging,
    reads,
    active,
    carriedHolders,
    solids,
  );
  const coupledCarried: ReadonlySet<number> = new Set(
    [...carriedHolders].filter(([, { relation }]) => rows.includes(relation)).map(([body]) => body),
  );
  const order: IAutoMovieStagingResult<IAutoMovieResolvedOrder> = passes.orderSolve(
    {
      staging,
      reads,
      active,
      open: openForOrder,
      rows,
    },
  );
  if (!order.success) return order;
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
        ? order.value
        : {
            ...order.value,
            parts: neededParts(order.value.parts, props.needed),
          },
      near,
      guess: props.guess === undefined ? null : standLocked(props.guess, locked),
      kept,
      ways: waysAt(timed.ways, second, side),
      rolled: rolledAt({ passes, staging, schedule }, pieces, second, side),
      tied: tiedAt({ passes, staging, reads, schedule, tracks: followed.tracks }, pieces, active, second, side),
      masses: props.masses ?? [],
      solids,
      ...(props.rates === undefined ? {} : { rates: props.rates }),
      stated: coupledCarried.size === 0
        ? props.stated
        : (body, freedom) => (freedom === "root" && coupledCarried.has(body) ? false : props.stated(body, freedom)),
      carried: coupledCarried,
      bases: basesAt(staging, seconds, second),
      tracks: followed.tracks,
    },
  );
  if (!answer.success) return answer;
  return { success: true, value: { second, ...answer.value } };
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

/** The parts that answer some statements, with those whose results they take. */
function neededParts(
  parts: readonly IAutoMovieResolvedPart[],
  statements: readonly number[],
): readonly IAutoMovieResolvedPart[] {
  const needed: Set<number> = new Set();
  const add = (number: number): void => {
    if (needed.has(number)) return;
    needed.add(number);
    parts[number]!.after.forEach(add);
  };
  for (const [number, part] of parts.entries())
    if (
    part.statements.some((
    one,
  ) => statements.includes(one))
  )
    add(number);
  const kept: readonly number[] = [...parts.keys()].filter((number) =>
    needed.has(number),
  );
  return kept.map((number) => ({
    ...parts[number]!,
    after: parts[number]!.after.map((other) => kept.indexOf(other)),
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
): {
  readonly open: readonly IAutoMovieResolvedPart.IUnknown[];
  readonly carried: ReadonlyMap<number, { readonly relation: number; readonly holder: IBodyHolder }>;
} {
  const statements: readonly number[] = Array.from(new Set(active)).sort((a, b) => a - b);
  const relations: readonly number[] = statements.filter(
    (one) => staging.statements[one]!.statement.type === "relation",
  );
  if (relations.length === 0) return { open, carried: new Map() };
  const ways: ReadonlySet<number> = findRootWays(staging, statements);
  const leads: readonly IRelationLead[] = readLeads(staging, relations, ways);
  const shares: readonly IRelationShareRow[] = settleLeaders(staging, leads, (groups) =>
    groups.map((): ILeadPart => ({ part: 1 / groups.length, gains: null, yields: null })),
  );
  const leaders: Int32Array = wholeLeaders(staging, shares);
  const based: ReadonlySet<number> = findRootWays(
    staging,
    statements.filter((one) => staging.statements[one]!.statement.type === "base"),
  );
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
    const existing: IAutoMovieResolvedPart.IUnknown | undefined = openByBody.get(body);
    if (existing !== undefined && existing.coordinates.length > 0) continue;
    const holder: IBodyHolder | null = holdOf(staging.statements[relation]!, body);
    if (holder === null) continue;
    candidates.set(body, { relation, holder });
  }
  if (candidates.size === 0) return { open, carried: new Map() };
  const hasOpenUnknown = (body: number): boolean => {
    const entry: IAutoMovieResolvedPart.IUnknown | undefined = openByBody.get(body);
    return entry !== undefined && (entry.root || entry.coordinates.length > 0);
  };
  const reachesOpen = (body: number): boolean => {
    const seen: Set<number> = new Set();
    let at: number = body;
    while (at >= 0 && !seen.has(at)) {
      seen.add(at);
      if (hasOpenUnknown(at)) return true;
      const next = candidates.get(at);
      if (next === undefined) return false;
      at = next.holder.holder;
    }
    return false;
  };
  const carried: Map<number, { readonly relation: number; readonly holder: IBodyHolder }> = new Map();
  const added: IAutoMovieResolvedPart.IUnknown[] = [];
  for (const [body, info] of candidates) {
    if (!reachesOpen(body)) continue;
    carried.set(body, info);
    const existing: IAutoMovieResolvedPart.IUnknown | undefined = openByBody.get(body);
    if (existing === undefined)
      added.push({ body, root: true, coordinates: new Int32Array(0) });
    else if (!existing.root)
      openByBody.set(body, { ...existing, root: true });
  }
  if (added.length === 0 && open.every((one) => openByBody.get(one.body) === one))
    return { open, carried };
  return {
    open: [...open.map((one) => openByBody.get(one.body)!), ...added],
    carried,
  };
}

/**
 * Keep a carrying relation in `solvePose` rows whenever its carried body is read by another
 * active statement or active solid pair, so moving the bearer moves the carried body in the solve.
 */
function carriedRows(
  staging: ITimed["staging"],
  reads: ITimed["reads"],
  active: Int32Array,
  carried: ReadonlyMap<number, { readonly relation: number; readonly holder: IBodyHolder }>,
  solids: IPoseSolids | null,
): Int32Array {
  if (carried.size === 0) return new Int32Array(0);
  const coupled: Set<number> = new Set();
  for (let i: number = 0; i < active.length; ++i) {
    const statement: number = active[i]!;
    const resolved = staging.statements[statement]!;
    if (resolved.rank === null && resolved.statement.type !== "coupling")
      continue;
    for (const { body } of reads.statements[statement]!.unknowns) {
      const info = carried.get(body);
      if (info !== undefined && info.relation !== statement) coupled.add(body);
    }
  }
  if (solids !== null && solids.solids.pairs.length > 0) {
    const { first } = solids;
    const bodyOfLink = (link: number): number => {
      for (let body: number = 0; body < staging.bodies.length; ++body) {
        const start: number = first[body]!;
        if (start >= 0 && link >= start && link < start + staging.bodies[body]!.rig.links.length)
          return body;
      }
      return -1;
    };
    for (const { pair, statement } of solids.solids.pairs) {
      if (statement === null) continue;
      const a: number = bodyOfLink(pair.a);
      const b: number = bodyOfLink(pair.b);
      if (carried.has(a)) coupled.add(a);
      if (carried.has(b)) coupled.add(b);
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
