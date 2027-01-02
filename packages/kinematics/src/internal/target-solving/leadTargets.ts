import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import type { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import { readTerm } from "../approach-laying/readTerm";
import { placeFinding } from "../finding-placing/placeFinding";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { holdFindings } from "../leg-solving/holdFindings";
import { tellWork } from "../leg-solving/tellWork";
import { valueOrBefore } from "../leg-solving/valueOrBefore";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import { solvedPrefix } from "../span-correcting/solvedPrefix";
import { repeatSolve } from "../span-recalling/repeatSolve";
import { turnStrikes } from "../strike-resolving/turnStrikes";
import { layWayJoints } from "../way-playing/layWayJoints";
import type { IApproachPlan } from "./IApproachPlan";
import type { IPassedPose } from "./IPassedPose";
import type { IPosedTarget } from "./IPosedTarget";
import type { ITarget } from "./ITarget";
import { assumeApproaches } from "./assumeApproaches";
import { carryPlaced } from "./carryPlaced";
import { findTargets } from "./findTargets";
import { fitRates } from "./fitRates";
import { indexArrivals } from "./indexArrivals";
import { layApproaches } from "./layApproaches";
import { planApproaches } from "./planApproaches";
import { poseTarget } from "./poseTarget";
import { prepareMovement } from "./prepareMovement";
import { preparePeakShapes } from "./preparePeakShapes";
import { preparePostures } from "./preparePostures";
import { prepareTargetBodies } from "./prepareTargetBodies";
import type { prepareTargetTimes } from "./prepareTargetTimes";
import { rankTargets } from "./rankTargets";
import { straightWays } from "./straightWays";
import { trackAnswers } from "./trackAnswers";
import { underMoved } from "./underMoved";
import { weighTargets } from "./weighTargets";

/**
 * Lead what no base states through every pose that a statement asks for.
 *
 * Every target gets a pose of its own near the rest of the rig, and then each joint goes from
 * one to the next. An inner point is led first, so an outer one finds its way there. Speeds
 * at the targets come behind them, because they are measured against the ways without them. A way that
 * shall be straight in space is drawn to its line last, from where all of this has led it.
 *
 * Each pose hears from the first solve on what bears its body, so none is found that would tip over
 * and has to be found again.
 *
 * A strike whose struck body leaves as it is stated is turned along the push that this needs before its
 * pose is solved. The striking body keeps its declared way, and the struck one gets its departure.
 *
 * Without such a target the movement stays as it is. A target that finds no pose is told at its statement
 * and left out, and each further part that finds nothing leaves what was there before it.
 *
 * @param initial The movement with everything that earlier steps have finished.
 * @param earlier What the steps before this one have solved, for a hold that goes on from them.
 * @param heard Where masses go at the second of a target, by a movement that was led through these targets before.
 * @param times The sweep of this clock, shared by the steps of a play. Absent, this step makes its own.
 */
export function leadTargets(
  declared: ITimed,
  initial: IMovement,
  step: number,
  earlier: readonly ISolvedKnot[] = [],
  heard: ReadonlyMap<number, readonly AutoMovieKinematicsPoseSolve.IMassPlace[]> = new Map(),
  times?: prepareTargetTimes.ITimes,
  givenTargets?: readonly ITarget[],
): ILed {
  const { movement: start, targets: found } = layWayJoints(
    declared,
    initial,
    step,
    givenTargets ?? findTargets(declared, step, times),
  );
  if (found.length === 0)
    return {
      timed: declared,
      movement: start,
      targets: [],
      plans: [],
      assumed: [],
    };
  const { passes, staging } = declared;
  /** What a part of this pass has made, or what was there before it. */
  const madeOr = <Value>(
    answer: IAutoMovieStagingResult<Value, unknown>,
    before: Value,
  ): Value =>
    valueOrBefore(
      passes,
      ["bodies", declared.steps[step]!.stretches[0]!.body],
      answer,
      before,
    );
  const timed: ITimed = madeOr(
    turnStrikes(
      declared,
      start,
      found.flatMap(({ statements }) => statements),
    ),
    declared,
  );
  const ranks: readonly number[] = rankTargets(
    timed.reads,
    found,
    timed.staging,
  );
  let movedChanged: ReadonlyMap<number, readonly number[]> = new Map();
  let arrivals: ReadonlyMap<number, readonly number[]> = new Map();
  let movedPieces: readonly IAutoMovieResolvedPieces[] | null = null;
  const weighed = madeOr(
    weighTargets(
      timed,
      start,
      step,
      found.map(({ second }) => second),
      (changed, pieces, catches) => {
        movedChanged = changed;
        movedPieces = pieces;
        arrivals = catches;
      },
    ),
    new Map(),
  );
  /** What a pose hears of the masses. Where they went counts before where they would be at rest. */
  const weightsAt = (
    second: number,
  ): readonly AutoMovieKinematicsPoseSolve.IMassPlace[] => {
    const known: readonly AutoMovieKinematicsPoseSolve.IMassPlace[] = heard.get(second) ??
      [];
    const extra: readonly AutoMovieKinematicsPoseSolve.IMassPlace[] = weighed.get(second) ??
      [];
    if (known.length === 0) return extra;
    if (extra.length === 0) return known;
    const seen: Set<number> = new Set();
    for (let i: number = 0; i < known.length; ++i) {
      const group = known[i]!.bodies;
      for (let j: number = 0; j < group.length; ++j) seen.add(group[j]!);
    }
    return [
      ...known,
      ...extra.filter(({ bodies }) => !bodies.some((body) => seen.has(body))),
    ];
  };
  /** Bodies whose mass was moved before any pose, so that nothing of their first way is left. */
  const moved: ReadonlySet<number> = new Set(
    Array.from(movedChanged.values()).flat(),
  );
  const participants = targetBodies(timed, start, found, moved, heard, weighed);
  let movement: IMovement = start;
  let targets: readonly IPosedTarget[] = [];
  let plans: readonly IApproachPlan[] = [];
  let passed: readonly IPassedPose[] = [];
  let beyond: ILed["assumed"] = [];
  // Only the last ways are played, so what an earlier laying tells goes with it.
  let release: () => void = () => undefined;

  const shapeOf = preparePeakShapes(timed.passes);
  const lay = (): IAutoMovieStagingResult<null> => {
    const held: ReturnType<typeof holdFindings> = holdFindings(timed);
    const laid: ReturnType<typeof layApproaches> = layApproaches(
      held.timed,
      { ...start, added: movement.added },
      targets,
      plans,
      passed,
      movedPieces === null
        ? undefined
        : { changed: movedChanged, pieces: movedPieces },
      movement === start ? undefined : movement,
      shapeOf,
    );
    if (!laid.success) return laid;
    ({ movement, beyond } = laid.value);
    if (laid.value.plans) plans = laid.value.plans;
    ({ release } = held);
    return { success: true, value: null };
  };
  const until = found.at(-1)!.second;
  const last = ranks.reduce((most, rank) => Math.max(most, rank), 0);
  const { replay } = timed;
  const handedBack = new Set<number>();
  const answers = replay?.poses
    ? trackAnswers(targets, replay.before?.targets, replay.now.targets.length)
    : undefined;
  for (let pass: number = 0; pass <= last; ++pass) {
    const posed: IPosedTarget[] = [...targets];
    const solved: ISolvedKnot[] = targets.map(({ knot }) => knot);
    const postures = preparePostures(staging, targets, earlier, solved, posed);
    let shared: ReturnType<typeof prepareMovement> | undefined;
    const read: readonly IAutoMovieResolvedPieces[] = movedPieces === null
      ? movement.pieces
      : underMoved(movement.pieces, movedPieces, moved);
    for (const [index, original] of found.entries()) {
      if (ranks[index] !== pass) continue;
      const target: ITarget = atCatch(original, arrivals.get(original.second));
      const pieces: readonly IAutoMovieResolvedPieces[] = madeOr(
        carryPlaced(timed, read, target, posed, movedChanged),
        read,
      );
      const masses: ReturnType<typeof weightsAt> = weightsAt(target.second);
      const caught = arrivals.get(target.second);
      const walking: ReadonlySet<number> | undefined = movedPieces === null
        ? undefined
        : !caught?.length
          ? moved
          : new Set([...moved].filter((body) => !caught.includes(body)));
      const solve = (at: ITimed): ReturnType<typeof poseTarget> => tellWork(
        staging.staging.id,
        "pose",
        target.statements.length === 1
          ? staging.statements[target.statements[0]!]!.address
          : null,
        () =>
          poseTarget(
            at,
            { ...movement, pieces: read, placed: pieces, participants },
            target,
            targets,
            solved,
            masses,
            posed,
            read === movement.pieces
              ? (shared ??= prepareMovement(timed, movement, until))
              : undefined,
            walking,
            earlier,
            postures,
          ),
        at.passes.progress === undefined
          ? {}
          : { __automovieMotionProgress: at.passes.progress },
      );
      const one: ReturnType<typeof poseTarget> = !answers || !replay
        ? solve(timed)
        : answers(
            (key) =>
              repeatSolve(
                timed,
                replay.now.targets,
                replay.before?.targets,
                read,
                target.second,
                {
                  ...key,
                  step,
                  target,
                  participants,
                  masses,
                  walking,
                  earlier,
                  ...(pieces === read ? {} : { placed: pieces }),
                  locks: movement.locks,
                  led: movement.led,
                  added: movement.added.pieces,
                  parts: movement.added.parts,
                  prepared: read === movement.pieces ? until : target.second,
                },
                solve,
                (value) => value,
              ),
            pass,
          );
      if (!one.success)
        one.errors.forEach((finding) =>
          passes.tell(placeFinding(staging, target.statements[0]!, finding)),
        );
      if (!one.success || one.value === null) continue;
      posed.push(one.value);
      solved.push(one.value.knot);
    }
    targets = posed.sort((a, b) => a.second - b.second);
    plans = planApproaches(timed, step, targets);
    if (
      pass === last &&
      start.added.statements.length === 0 &&
      staging.staging.clearance === null
    )
      for (const plan of plans) {
        const meet = plan.meets.at(-1);
        if (
          !meet ||
          !meet.isBeginStated ||
          meet.beside.length ||
          plan.stands ||
          plan.paced
        )
          continue;
        const target = posed[meet.target]!;
        const given = handBack(timed, start, plan, target);
        if (given) {
          posed[meet.target] = given;
          handedBack.add(meet.target);
        }
      }
    madeOr(lay(), null);
  }

  const fitted: IPosedTarget[] = [...targets];
  const slots = indexArrivals(plans);
  // Rates read the same position pass until every arrival has been fitted.
  // No speed question means no array of knots or moment index.
  let positions: ReturnType<typeof solvedPrefix> | undefined;
  const positionsOf = () => {
    positions ??= solvedPrefix(targets.map(({ knot }) => knot));
    return positions;
  };
  for (const index of targets.keys()) {
    if (handedBack.has(index)) continue;
    const rates = fitRates(
      timed, movement, targets, plans, index, start.pieces, slots(index), shapeOf, positionsOf, participants,
    );
    const one = madeOr(rates, { target: targets[index]!, plans });
    fitted[index] = rates.success && !rates.warnings?.length
      ? one.target
      : { ...one.target, reported: true };
    ({ plans } = one);
  }
  const changed = fitted.some((one, index) => one.knot !== targets[index]!.knot);
  targets = fitted;
  if (changed) madeOr(lay(), null);
  // Each laying writes the movement itself, so the answer here is the one that is there already.
  madeOr(
    straightWays(
      timed,
      movement,
      targets,
      plans,
      (poses) => {
        passed = poses;
        const laid: IAutoMovieStagingResult<null> = lay();
        return laid.success ? { success: true, value: movement } : laid;
      },
      shapeOf,
      participants,
    ),
    movement,
  );
  const assumed = madeOr(assumeApproaches(timed, movement, targets, plans), []);
  release();
  return {
    timed,
    movement,
    targets,
    plans,
    assumed: [...assumed, ...beyond],
  };
}

/**
 * All ranks of the step share their solved knots. Keep the same bodies
 * throughout, including holders, named moments and fixed frame owners.
 * An undeclared touch can connect components that the staging separates.
 */
function targetBodies(
  timed: ITimed,
  movement: IMovement,
  targets: readonly ITarget[],
  moved: ReadonlySet<number>,
  ...places: readonly ReadonlyMap<number, readonly AutoMovieKinematicsPoseSolve.IMassPlace[]>[]
): Int32Array | undefined {
  const count = timed.staging.bodies.length;
  if (count < 2 || timed.touches?.length) return undefined;
  const used = new Set(moved);
  const statements = new Set<number>();
  for (const target of targets) {
    for (const { body } of target.open) used.add(body);
    for (const body of target.roots) used.add(body);
    for (const number of target.statements) statements.add(number);
    for (const bySecond of places)
      for (const { bodies } of bySecond.get(target.second) ?? [])
        for (const body of bodies) used.add(body);
  }
  for (const { bodies } of movement.masses)
    for (const body of bodies) used.add(body);
  for (const { a, b } of movement.gaps ?? []) {
    used.add(a.body);
    used.add(b.body);
  }
  return (timed.targetBodies ?? prepareTargetBodies())(timed, used, statements);
}

/**
 * An isolated slide passing an instantaneous place has one outgoing
 * rate, that of its continuing base. Take it before the first laying.
 * A hold, a prescribed speed or another unknown needs the full rate solve.
 */
function handBack(
  { staging, schedule: { seconds } }: ITimed,
  start: IMovement,
  { body, freedom, until }: IApproachPlan,
  target: IPosedTarget,
): IPosedTarget | null {
  const { second, knot, statements, laid } = target;
  if (target.reported || knot.parts.some(({ stopped }) => stopped !== "settled")) return null;
  if (freedom === "root" || until !== second || statements.length !== 1 || laid.length !== 1 ||
    laid[0]!.root || laid[0]!.coordinates.length !== 1 || knot.before || knot.carried?.length ||
    knot.asked.length !== 1 || knot.asked[0]!.statements.length !== 1 || knot.asked[0]!.statements[0] !== statements[0]) return null;
  const unknowns = knot.asked[0]!.unknowns;
  if (unknowns.length !== 1 || unknowns[0]!.body !== body || unknowns[0]!.root ||
    unknowns[0]!.coordinates.length !== 1 || unknowns[0]!.coordinates[0] !== freedom) return null;
  const { fixed, rig, to } = staging.bodies[body]!;
  const axis = rig.coordinates[freedom]!;
  if (
    !fixed ||
    second >= seconds[to]! ||
    rig.couplings.length ||
    axis.motion !== "slide" ||
    axis.by !== null
  )
    return null;
  const { statement, from, to: end, frames } = staging.statements[statements[0]!]!;
  if (statement.type !== "goal" || statement.aim.type !== "frame" || statement.aim.velocity !== undefined ||
    seconds[from] !== seconds[end] || !frames.every((frame) => frame.type === "fixed" && (frame.body === body || frame.body < 0)))
    return null;
  const curve = start.pieces.find((one) =>
    one.body === body && one.interval.start <= second && second < one.interval.end)?.coordinates[freedom];
  if (!curve || curve.repeats) return null;
  const rate = readTerm(curve, second, "right")[1];
  const one = knot.pose.bodies.find((entry) => entry.body === body);
  if (
    !one ||
    rate === 0 ||
    one.values[freedom]! <= axis.least ||
    one.values[freedom]! >= axis.most
  )
    return null;
  const rates = one.rates?.slice() ?? new Float64Array(one.values.length);
  rates[freedom] = rate;
  const pose = {
    bodies: knot.pose.bodies.map((item) =>
      item === one ? { ...item, rates } : item,
    ),
  };
  return { ...target, knot: { ...knot, pose } };
}

/**
 * At the next support the mass places the body, while the contact and the
 * open joints decide its attitude. Lay that pose too, or the last attitude
 * from the flight stays on the root while the joints take the new support.
 */
function atCatch(
  target: ITarget,
  bodies: readonly number[] | undefined,
): ITarget {
  if (bodies === undefined) return target;
  const arriving = target.open.filter(
    ({ body, root }) => !root && bodies.includes(body),
  );
  if (arriving.length === 0) return target;
  return {
    ...target,
    roots: [...target.roots, ...arriving.map(({ body }) => body)],
    open: target.open.map((one) =>
      arriving.includes(one) ? { ...one, root: true } : one,
    ),
  };
}

/** The movement through the targets of one step. */
interface ILed {
  /** The staging in which each strike is turned along its push. */
  readonly timed: ITimed;

  readonly movement: IMovement;

  /** The targets with their poses, in order of time. */
  readonly targets: readonly IPosedTarget[];

  /** When each freedom sets off for each of them. */
  readonly plans: readonly IApproachPlan[];

  /** What was decided for the author. */
  readonly assumed: readonly AutoMovieKinematicsStagingReporting.IAssumed[];
}
