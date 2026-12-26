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
import { followDelays } from "../frame-owners/followDelays";
import { linksOfPart } from "../frame-owners/linksOfPart";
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
import { countsOnSide } from "../schedule-setting/countsOnSide";
import { orderSeconds } from "../schedule-setting/orderSeconds";
import { heldFrames } from "../solve-order/heldFrames";
import { holdOf } from "../solve-order/holdOf";
import { prepareLeaders } from "../solve-order/prepareLeaders";
import type { prepareSolvePlan } from "../solve-order/prepareSolvePlan";
import { rigTies } from "../solve-order/rigTies";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import type { IBodyHolder } from "../staging-reading/IBodyHolder";
import { numberUnknowns } from "../staging-reading/numberUnknowns";
import { waysAt } from "../way-playing/waysAt";
import type { IPoseSolids } from "./IPoseSolids";
import { approachOf } from "./approachOf";
import { clearEntry } from "./clearEntry";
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
    /** The current span's declaration and dependency order, if it is solving several knots. */
    readonly plan?: ReturnType<typeof prepareSolvePlan>;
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
    /** The stated couplings of `pieces`, followed for more seconds than this one. Absent, they are followed up to it. */
    readonly ties?: ReturnType<typeof followTies>;
    /** The side whose rates alone are asked, for what counts on it. Absent, the pose of the second is solved. */
    readonly rated?: AutoMovieCompilerSide;
  },
): IAutoMovieStagingResult<ISolvedKnot> {
  const { reads, schedule } = timed;
  const { rated, second, pieces } = props;
  const { seconds } = schedule;
  // A common rate has to serve both sides of an interior knot. At a body's
  // endpoints and on the separate solves of a break, only one side counts.
  const passes: ITimed["passes"] = {
    ...timed.passes,
    solvePose: (unit, request) => {
      if (rated !== undefined)
        return timed.passes.solvePose(unit, { ...request, rounds: 0 });
      const asked = approachContact(request);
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
      const passing: Int32Array = Int32Array.from(
        asked.part.unknowns.flatMap(({ body }) => {
          const { from, to } = timed.staging.bodies[body]!;
          return seconds[from]! < second && second < seconds[to]! ? [body] : [];
        }),
      );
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
  // A clearance restart must approach from the posture the motion actually
  // shows. Keep a solved opening when available, without solving it again.
  const held: number = kept.length;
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
      if (moment === null || moment === undefined || seconds[moment]! >= second) continue;
      if (props.needed !== undefined && approach?.own.length === 0 && statement.aim.within.most !== undefined)
        (openings ??= new Map()).set(number, moment);
      if (kept.some((one) => one.moment === moment)) continue;
      const opening = props.solved.find((one) => one.second === seconds[moment]);
      if (opening !== undefined) kept.push({ moment, pose: opening.pose });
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
  )(second, side, openForOrder);
  const rows: Int32Array = carriedRows(
    passes,
    staging,
    reads,
    active,
    carriedHolders,
    solids,
    near,
    guessPose,
  );
  const coupledCarried: ReadonlySet<number> = new Set(
    [...carriedHolders].filter(([, { relation }]) => rows.includes(relation)).map(([body]) => body),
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
            staging,
            order.value.parts,
            carriedHolders,
            rows,
            openForOrder,
          ),
        };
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
            parts: neededParts(resolvedOrder.parts, props.needed),
          },
      near,
      guess: guessPose,
      kept,
      ways: waysAt(timed.ways, second, side),
      rolled: rolledAt({ passes, staging, schedule }, pieces, second, side),
      tied: tiedAt({ passes, staging, reads, schedule, tracks: followed.tracks }, pieces, active, second, side, props.ties),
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
  if (props.needed === undefined || (kept.length === 0 && openings === undefined))
    return { success: true, value: { second, ...answer.value } };
  const sources = targetSources(timed, answer.value.asked, kept, held, openings);
  return { success: true, value: { second, ...answer.value, ...sources } };
}

/**
 * Start a free approach on the side of its solved opening. A group of
 * contacts has to choose a common fold in the pose search instead.
 */
function approachContact(request: AutoMovieKinematicsPoseSolve.IProps): AutoMovieKinematicsPoseSolve.IProps {
  const { kept, habits, part, staging, near } = request;
  if (kept.length === 0 || habits.length === 0 || part.statements.length !== 1) return request;
  const resolved = staging.statements[part.statements[0]!]!;
  const { statement } = resolved;
  if (statement.type !== "goal" || statement.aim.type !== "measure" ||
    statement.aim.measure.type !== "clearance" || statement.aim.within.most === undefined) return request;
  const approach = approachOf(resolved);
  if (approach === null || approach.from === null || approach.own.length > 0) return request;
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
        if (habits.includes(column + i)) values[coordinate] = origin.values[coordinate]!;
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
          if (!kept.some(({ moment }, i) => i < held && moment === opening)) optional.add(opening);
          include(opening, part.unknowns.map(({ body }) => body));
        }
      }
      const pair = (): readonly number[] => frames.slice(0, 2).flatMap(bodiesOfFrame);
      if (statement.type === "relation" && statement.meet === "surfaces") include(from, pair());
      for (const { moment, of } of reads.statements[index]!.values)
        include(moment, of.type === "frame"
          ? heldFrames(frames[of.frame]!, moment).flatMap(bodiesOfFrame)
          : pair());
    }
  }
  const usedPoses = kept.flatMap(({ moment, pose }) => {
    const used: ReadonlySet<number> | undefined = sources.get(moment);
    if (used === undefined || used.size === 0) return [];
    return [{ moment, pose: { bodies: pose.bodies.filter(({ body }) => used.has(body)) } }];
  });
  return {
    ...(usedPoses.length > 0 ? { kept: usedPoses } : {}),
    ...(optional.size === 0 ? {} : {
      // Record availability at the time of the solve. A different name for
      // the same instant in the retained poses says nothing about it.
      openings: Array.from(optional, (moment) => ({
        moment, solved: kept.some((one) => one.moment === moment),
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
      if (statement.type !== "goal" || statement.when.type !== "interval" || statement.aim.type !== "measure")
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
  prepare: typeof prepareLeaders,
): {
  readonly open: readonly IAutoMovieResolvedPart.IUnknown[];
  readonly carried: ReadonlyMap<number, { readonly relation: number; readonly holder: IBodyHolder }>;
} {
  if (!active.some((one) => staging.statements[one]!.statement.type === "relation"))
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
 * active statement, an explicit solid statement, or a global clearance pair that lies within
 * clearance margin at `near` or `guess` — except when the paired link rides rigidly inside the
 * carrier's `holder.on` subtree (e.g., fingers closing on a held object in the same hand), where
 * moving `holder.on` or its ancestors shifts both identically.
 */
function carriedRows(
  passes: ITimed["passes"],
  staging: ITimed["staging"],
  reads: ITimed["reads"],
  active: Int32Array,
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
    strict: boolean = false,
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
        return strict
          ? otherLocalLink > holderLink && otherLocalLink <= bearerLink.last
          : otherLocalLink >= holderLink && otherLocalLink <= bearerLink.last;
      }
      at = bearer;
    }
    return false;
  };
  const isBearerSubtreeRelativeGoal = (
    resolved: ITimed["staging"]["statements"][number],
    readStmt: ITimed["reads"]["statements"][number],
    carriedBody: number,
  ): boolean => {
    const { statement, sets } = resolved;
    if (
      statement.type !== "goal" ||
      statement.roots !== undefined ||
      statement.aim.type !== "measure" ||
      (statement.aim.measure.type !== "clearance" &&
        statement.aim.measure.type !== "inside") ||
      sets.length < 2
    )
      return false;
    const isBearerOfCarried = (body: number): boolean => {
      const seen: Set<number> = new Set();
      let at: number = carriedBody;
      while (at >= 0 && !seen.has(at)) {
        seen.add(at);
        const info = carried.get(at);
        if (info === undefined) return false;
        if (info.holder.holder === body) return true;
        at = info.holder.holder;
      }
      return false;
    };
    for (const { body, coordinates } of readStmt.may) {
      if (body === carriedBody) {
        if (coordinates.length > 0) return false;
        continue;
      }
      if (!isBearerOfCarried(body)) return false;
      const rig = staging.bodies[body]!.rig;
      for (let k: number = 0; k < coordinates.length; ++k) {
        const coord = rig.coordinates[coordinates[k]!];
        if (
          coord === undefined ||
          !ridesOnBearerSubtree(carriedBody, body, coord.link, true)
        )
          return false;
      }
    }
    for (let s: number = 0; s < 2; ++s) {
      for (const part of sets[s]!.parts) {
        if (part.body === carriedBody) continue;
        const links = linksOfPart(staging.bodies[part.body]!.rig, part);
        if (links.length === 0) return false;
        for (let k: number = 0; k < links.length; ++k) {
          if (!ridesOnBearerSubtree(carriedBody, part.body, links[k]!))
            return false;
        }
      }
    }
    return true;
  };

  const coupled: Set<number> = new Set();
  for (let i: number = 0; i < active.length; ++i) {
    const statement: number = active[i]!;
    const resolved = staging.statements[statement]!;
    if (resolved.rank === null && resolved.statement.type !== "coupling")
      continue;
    const readStmt = reads.statements[statement]!;
    for (const { body } of readStmt.unknowns) {
      const info = carried.get(body);
      if (info === undefined || info.relation === statement) continue;
      if (isBearerSubtreeRelativeGoal(resolved, readStmt, body)) continue;
      coupled.add(body);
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
    const globalCandidates: {
      readonly pair: AutoMoviePhysicsClearanceReading.IProps["pairs"][number];
      readonly a: number;
      readonly b: number;
      readonly coupleA: boolean;
      readonly coupleB: boolean;
    }[] = [];
    for (const { pair, statement } of solids.solids.pairs) {
      const a: number = bodyOfLink(pair.a);
      const b: number = bodyOfLink(pair.b);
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
        if (coupleA) coupled.add(a);
        if (coupleB) coupled.add(b);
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
        const remaining = [...unresolved];
        for (const probe of probes) {
          if (remaining.length === 0) break;
          const involvedBodies: Set<number> = new Set();
          for (const { a, b } of remaining) {
            if (a >= 0) involvedBodies.add(a);
            if (b >= 0) involvedBodies.add(b);
          }
          const places: Float64Array = new Float64Array(
            7 * solids.solids.bodies.links.length,
          );
          const sweptBodies: Set<number> = new Set();
          for (const body of involvedBodies) {
            const start: number = first[body]!;
            if (start < 0) continue;
            const bodyPose = probe.bodies.find((one) => one.body === body);
            if (bodyPose === undefined) continue;
            const swept = passes.sweepTree({
              rig: staging.bodies[body]!.rig,
              pose: bodyPose,
              want: {},
            });
            if (!swept.success) continue;
            places.set(swept.value.frames, 7 * start);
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
          for (let i: number = remaining.length - 1; i >= 0; --i) {
            const { a, b, coupleA, coupleB } = remaining[i]!;
            if (
              (!coupleA || coupled.has(a)) &&
              (!coupleB || coupled.has(b))
            )
              remaining.splice(i, 1);
          }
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
  staging: ITimed["staging"],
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
  const adj: Set<number>[] = Array.from({ length: n }, (_, i) => new Set(parts[i]!.after));
  const extraUnknowns: Map<number, IAutoMovieResolvedPart.IUnknown[]> = new Map();
  let roots: Int32Array | null = null;
  const tiesByBody: Map<number, readonly (readonly number[])[]> = new Map();
  const rigCoordTiesOf = (body: number): readonly (readonly number[])[] => {
    let cached = tiesByBody.get(body);
    if (cached !== undefined) return cached;
    roots ??= numberUnknowns(staging);
    const base: number = roots[body]! + 1;
    const end: number = roots[body + 1]!;
    cached = rigTies(staging, roots, body)
      .map(({ unknowns }) =>
        unknowns.filter((u) => u >= base && u < end).map((u) => u - base),
      )
      .filter((coords) => coords.length > 1);
    tiesByBody.set(body, cached);
    return cached;
  };
  let changed: boolean = false;

  for (const [, { relation, holder }] of carried) {
    if (!rows.includes(relation) || holder.holder < 0) continue;
    const carriedPart: number = parts.findIndex((part) =>
      part.statements.includes(relation),
    );
    if (carriedPart < 0) continue;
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
      if (coordTies.length > 0) {
        for (let prevSize: number = -1; prevSize !== chainCoords.size; ) {
          prevSize = chainCoords.size;
          for (const tie of coordTies) {
            if (!tie.some((c) => chainCoords.has(c))) continue;
            for (const c of tie)
              if (openCoordSet.has(c)) chainCoords.add(c);
          }
        }
      }
    }
    const chainRoot: boolean = bearerOpen.root;
    if (!chainRoot && chainCoords.size === 0) continue;

    for (let i: number = 0; i < n; ++i) {
      const own = parts[i]!.unknowns.find((u) => u.body === holder.holder);
      if (own === undefined) continue;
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
    const carriedOwn = parts[carriedPart]!.unknowns.find(
      (u) => u.body === holder.holder,
    );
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
