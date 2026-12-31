import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieResolvedPose } from "@automovie/interface";
import { AutoMoviePhysicsClearanceProof } from "@automovie/physics";

import { frameOfLink } from "../frame-moving/frameOfLink";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { prepareMassWriters } from "../solve-order/prepareMassWriters";
import { takeStaged } from "../staged-answers/takeStaged";
import type { AskedDirection } from "../statement-measuring/AskedDirection";
import { sweepScene } from "../statement-measuring/sweepScene";
import { approachOf } from "../target-solving/approachOf";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import type { ISolvedSteps } from "./ISolvedSteps";
import { MET } from "./MET";
import { SETTLED } from "./SETTLED";
import { SMALL } from "./SMALL";
import { aimPins } from "./aimPins";
import { aimTurn } from "./aimTurn";
import { beginPose } from "./beginPose";
import { comparePoses } from "./comparePoses";
import { departPose } from "./departPose";
import { foldPins } from "./foldPins";
import { followBase } from "./followBase";
import { heldShift } from "./heldShift";
import { holdTarget } from "./holdTarget";
import { keepPosture } from "./keepPosture";
import { keepsPins } from "./keepsPins";
import { leaveSaddle } from "./leaveSaddle";
import { movePose } from "./movePose";
import { placeOfAsk } from "./placeOfAsk";
import { prepareBalance } from "./prepareBalance";
import { proveMisses } from "./proveMisses";
import { readState } from "./readState";
import { rowError } from "./rowError";
import { solveSteps } from "./solveSteps";
import { stepRanks } from "./stepRanks";
import { tryDirect } from "./tryDirect";
import { warmPose } from "./warmPose";

/**
 * Search the pose by the least work that finds it.
 *
 * One small matrix for each round serves as long as every wish can be met. Where it cannot,
 * the ranks decide from the pose on which that settled. Without one, the target is followed in
 * parts from a stated pose. A search that ends
 * without a slope at a miss that is not proven goes on where the miss still curves toward its
 * goal. An unstated pose can also leave a stationary miss by bending inside the available joint
 * ranges.
 */
export function searchPose(problem: IPoseProblem): ISolvedSteps {
  const start: IPoseState = readState(
    problem,
    beginPose(problem),
    undefined,
    true,
  );
  if (problem.freedoms.length === 0)
    return { state: start, rounds: 0, stopped: "settled", eased: true };
  if (problem.props.rounds <= 0) {
    // A rate reading may start at an already solved pose. An untried
    // movable pose that misses a wish has no claim to be the nearest.
    const met = start.misses.every(({ most }) => most <= 1);
    return {
      state: start,
      rounds: 0,
      stopped: met ? "settled" : "rounds",
      eased: met,
    };
  }

  if (problem.masses.length && fixedMassMiss(problem, start))
    return { state: start, rounds: 0, stopped: "settled", eased: true };
  const found: ISolvedSteps = searchFrom(problem, start);
  // A gathered step may give up a stronger wish while seeking a pose that meets them all.
  // A stalled search can leave that rank open just as exhaustion can.
  const kept = found.stopped !== "settled" && comparePoses(start, found.state, 0)
    ? { ...found, state: start, eased: false }
    : found;
  // Individual components can meet their intervals while their frame
  // misses the distance tolerance. Eliminate the common translation
  // or coupled pin residual over a few tangent steps, judging every
  // original rank on each resulting pose.
  let shifted: IPoseState = kept.state;
  for (let pass = 0; pass < 3 && shifted.misses.some(({ most }) => most > MET); ++pass) {
    const step = heldShift(problem, shifted);
    if (step === null) break;
    const state = readState(problem, movePose(problem, shifted.pose, step), undefined, true);
    if (state.findings.length || !comparePoses(state, shifted, 0) || !keepsPins(shifted, state))
      break;
    shifted = state;
  }
  const neighbour = adjacentFold(problem, shifted);
  if (neighbour) return { state: neighbour, rounds: kept.rounds, stopped: "settled", eased: false };
  if (shifted !== kept.state) return { ...kept, state: shifted, eased: false };
  return kept;
}

/**
 * A travel limit can trap a chain on the wrong fold of a held point. At the
 * end of a span there is one neighbouring fold to try. Take only its open
 * joint values and require every rank to settle again at this second. Solid
 * approaches need the sweep from their own opening in projectContacts.
 */
function adjacentFold(problem: IPoseProblem, state: IPoseState): IPoseState | null {
  const { reach } = problem.props;
  if (!reach?.jointsOnly || reach.other || reach.direction === undefined || problem.props.solids ||
      !state.misses.some(({ most }) => most > 1) || state.findings.length || problem.findings.length ||
      !state.box.limits.some((bound) => bound?.field === "acceleration" || bound?.field === "speed") ||
      problem.bodies.some(({ body, root }) => root || !reach.from.bodies.some((one) => one.body === body))) return null;
  const step = departPose(problem, reach.from, state.pose);
  if (!step.some((value) => value !== 0)) return null;
  const next = readState(problem, movePose(problem, state.pose, step), undefined, true);
  return !next.findings.length && next.misses.every(({ most }) => most <= SETTLED) &&
    comparePoses(next, state, 0) && keepsPins(state, next) ? next : null;
}

/**
 * At the minimum of the posture cost, a fixed centre cannot justify a
 * departure from settled pins. Leave its residual in the answer. A zero
 * derivative alone cannot distinguish a fixed branch from a straight one.
 */
function fixedMassMiss(problem: IPoseProblem, start: IPoseState): boolean {
  if (start.findings.length || problem.findings.length ||
    start.ease.offsets.some((value) => value !== 0)) return false;
  let missed = false;
  for (const rank of start.rows) for (const row of rank) {
    const error = Math.abs(rowError(row));
    if (row.statement < 0 && row.limit?.field === "mass") {
      if (row.change.some((value) => value !== 0)) return false;
      if (error > 1) missed = true;
    } else if (error > SETTLED) return false;
  }
  if (!missed) return false;
  const { staging, part, masses } = problem.props;
  // The problem has weighed these bodies, and without a finding every mass is stated.
  const weighed = new Map(masses.flatMap(({ bodies }) =>
    Array.from(bodies, (body) => [staging.bodies[body]!.rig, problem.ground.masses!.get(body)!] as const)));
  const writes = prepareMassWriters((rig) => ({ masses: weighed.get(rig)!, findings: [] }));
  return part.unknowns.every((unknown) =>
    !masses.some(({ bodies }) => bodies.includes(unknown.body)) ||
    !writes(staging.bodies[unknown.body]!.rig, unknown));
}

/** An exact value, whether declared directly or kept from another pose. */
function fixedDirection(axis: AskedDirection): boolean {
  return axis?.type === "kept" || (axis?.type === "range" && axis.least === axis.most);
}

/**
 * A complete frame hold on a free root determines its pose. Remove the
 * local frame after turning it, so even a half turn needs no small steps
 * to find the translation. Keep the usual search for a moving reference,
 * clearance or a limit on travel from another pose.
 */
function aimRoot(problem: IPoseProblem, start: IPoseState): IPoseState | null {
  const { freedoms, bodies, statements, ground, props } = problem;
  if (freedoms.length !== 6 || bodies.length !== 1 || !bodies[0]!.root ||
      problem.additions.length || problem.joints.length ||
      problem.masses.length || props.solids || (props.reach && !props.reach.jointsOnly) ||
      problem.findings.length || start.findings.length) return null;
  if (statements.length !== 1) return aimPins(problem, start, bodies[0]!.body);
  const asks = ground.asks.get(statements[0]!)!;
  const ask = asks[0];
  if (asks.length !== 1 || ask?.type !== "hold" || ask.surfaces !== null) return null;
  const attitude = ask.directions.slice(0, 3).every((axis) => axis === null);
  if (attitude && start.ease.offsets.some((value) => value !== 0)) return null;
  if (!ask.directions.every((axis, i) => (attitude && i < 3) || fixedDirection(axis))) return null;
  const { body } = bodies[0]!;
  const moving = ask.b.type === "fixed" && ask.b.body === body ? "b" : "a";
  const frame = ask[moving];
  if (frame.type !== "fixed" || frame.body !== body || frame.link !== 0 ||
      bodiesOfFrame(moving === "b" ? ask.a : ask.b).includes(body)) return null;
  const target = holdTarget(start.scene, ask, moving, attitude);
  if (!target?.rotation) return null;
  const rotation = AutoMovieGeometryQuaternion.multiply(target.rotation, AutoMovieGeometryQuaternion.inverse(frame.transform.rotation));
  // Turning an offset site with its position open leaves the root in place.
  const pose = { bodies: start.pose.bodies.map((one) => one.body === body
    ? { ...one, root: {
        position: attitude ? one.root.position : AutoMovieGeometryVector3.subtract(target.position, AutoMovieGeometryQuaternion.rotateVector(rotation, frame.transform.position)),
        rotation,
      } }
    : one) };
  const state = readState(problem, pose, undefined, true);
  return !state.findings.length && state.misses.every(({ most }) => most <= SETTLED)
    ? state
    : null;
}

/**
 * One hinge carries every point below it on a circle. With all three
 * coordinates of a point fixed, its radial direction determines the turn
 * uniquely in a range shorter than one revolution. A full attitude also
 * determines it, even at a point on the axis. Check every original row.
 */
function aimHinge(problem: IPoseProblem, start: IPoseState): IPoseState | null {
  const { freedoms, bodies, statements, ground } = problem;
  if (freedoms.length !== 1 || freedoms[0]!.kind !== "turn" ||
      problem.additions.length || problem.joints.length ||
      problem.masses.length || problem.props.solids || problem.findings.length ||
      start.findings.length) return null;
  const { body, coordinate } = freedoms[0]!;
  const own = bodies[body]!;
  const link = own.linkOf?.[coordinate];
  if (link === undefined || link <= 0 || own.rig.couplings.length || own.rig.shares.length)
    return null;
  const { joint, count, last } = own.rig.links[link]!;
  if (count !== 1 || joint < 0) return null;
  const { motion } = own.rig.rig.joints![joint]!;
  if (motion.type !== "axes" || motion.axes[0]!.motion !== "turn") return null;
  const arcs = () => aimTurn(problem, start, own.body, link, last, motion.axes[0]!.direction);
  if (statements.length !== 1) return arcs();
  const asks = ground.asks.get(statements[0]!)!;
  const ask = asks[0];
  if (ask?.type === "measure") return arcs();
  if (asks.length !== 1 || ask?.type !== "hold" || ask.surfaces !== null ||
      ask.a.type !== "fixed" || ask.b.type !== "fixed") return null;
  const carriesA = ask.a.body === own.body && ask.a.link >= link && ask.a.link <= last;
  const carriesB = ask.b.body === own.body && ask.b.link >= link && ask.b.link <= last;
  if (carriesA === carriesB) return null;
  const frame = carriesA ? ask.a : ask.b;
  const attitude = ask.directions.slice(3).every(fixedDirection);
  // A nonzero displacement stated in a turning reference moves with it.
  // Without a full attitude only coincidence fixes a point on that side.
  if (!attitude && !ask.directions.slice(0, 3).every((axis) => carriesA
    ? axis?.type === "range" && axis.least === 0 && axis.most === 0
    : fixedDirection(axis))) return arcs();
  const least = start.box.least[0]!;
  const most = start.box.most[0]!;
  const period = 2 * Math.PI;
  if (most - least >= period) return arcs();
  const target = holdTarget(start.scene, ask, carriesA ? "a" : "b", attitude);
  const swept = start.scene.placing.links[own.body];
  if (!target || !swept) return null;
  const pivot = frameOfLink(swept.frames, link);
  const end = frameOfLink(swept.frames, frame.link);
  const axis = AutoMovieGeometryQuaternion.rotateVector(pivot.rotation, motion.axes[0]!.direction);
  let turn: number;
  if (attitude) {
    if (!target.rotation) return null;
    const present = AutoMovieGeometryQuaternion.multiply(end.rotation, frame.transform.rotation);
    const delta = AutoMovieGeometryQuaternion.multiply(target.rotation, AutoMovieGeometryQuaternion.inverse(present));
    const sign = delta.w < 0 ? -1 : 1;
    turn = 2 * AutoMovieGeometryMath.atan2(sign * AutoMovieGeometryVector3.dot(axis, delta), sign * delta.w);
  } else {
    const point = AutoMovieGeometryVector3.add(end.position, AutoMovieGeometryQuaternion.rotateVector(end.rotation, frame.transform.position));
    const from = AutoMovieGeometryVector3.cross(axis, AutoMovieGeometryVector3.subtract(point, pivot.position));
    const to = AutoMovieGeometryVector3.cross(axis, AutoMovieGeometryVector3.subtract(target.position, pivot.position));
    const radius = AutoMovieGeometryVector3.length(from);
    if (radius <= ask.tolerance.distance ||
        Math.abs(AutoMovieGeometryVector3.length(to) - radius) > ask.tolerance.distance) return null;
    turn = AutoMovieGeometryMath.atan2(AutoMovieGeometryVector3.dot(axis, AutoMovieGeometryVector3.cross(from, to)), AutoMovieGeometryVector3.dot(from, to));
  }
  if (turn < least) turn += period;
  else if (turn > most) turn -= period;
  if (turn < least || turn > most || turn === 0) return null;
  const pose = movePose(problem, start.pose, Float64Array.of(turn));
  const state = readState(problem, pose, undefined, true);
  return !state.findings.length && state.misses.every(({ most }) => most <= SETTLED)
    ? state
    : null;
}

/**
 * Whether a pose is centred in all ranks and nothing beside it is easier.
 *
 * Without a departure that is plain. With one, the equations have to hold it in place: the easiest pose along
 * their slopes is then this pose, as where a fold in closed form leaves no freedom. That takes one small matrix,
 * and no other pose is read for it. A corner of a law and a bound that presses are left to the steps.
 */
function atRest(problem: IPoseProblem, state: IPoseState): boolean {
  if (state.findings.length || state.misses.some(({ most }) => most > SETTLED)) return false;
  const { offsets, weights } = state.ease;
  if (offsets.every((offset) => offset === 0)) return true;
  const held: IPoseRow[] = state.rows.flat().filter(({ lower, upper }) => lower === upper);
  if (!held.length || held.some(({ along }) => along !== null)) return false;
  const free: Uint8Array = new Uint8Array(offsets.length).fill(1);
  const { load, pull } = prepareBalance(held.map(({ change }) => change), weights, free, undefined, problem.work);
  const wanted: Float64Array = Float64Array.from(held, ({ change }) =>
    change.reduce((sum, slope, unknown) => sum + slope * offsets[unknown]!, 0));
  return pull(load(wanted)).every((change, unknown) =>
    Math.abs(change - offsets[unknown]!) <= SMALL * problem.freedoms[unknown]!.width);
}

function searchFrom(problem: IPoseProblem, start: IPoseState): ISolvedSteps {
  const { props, ranks } = problem;
  const { rounds: limit, solids } = props;
  let begun: IPoseState = start;
  if (atRest(problem, start)) return { state: start, rounds: 0, stopped: "settled", eased: true };

  // A start that was led to the contacts, or a former answer, stands in them already.
  const from: IPoseState["misses"] | null = props.former === undefined
    ? begun.misses
    : null;
  // A guess can itself be fully extended. Only a missed wish justifies a new start.
  let restored: number = 0;
  const open: number = begun.misses.findIndex((
    { most },
    rank: number,
  ): boolean =>
    ranks[rank]!.phase <= 2 && most > 1,
  );
  // One chain of a closed loop cannot fold alone. A link that stays in the world leaves its chain free.
  const isClosed: boolean = problem.joints.some(
    ({ ask: { a } }) => a.type !== "fixed" || a.body >= 0,
  );
  if (!isClosed && open >= 0) {
    const aimed = aimHinge(problem, begun) ?? aimRoot(problem, begun);
    if (aimed) return { state: aimed, rounds: 0, stopped: "settled", eased: true };
    const candidate: IAutoMovieResolvedPose | null = warmPose(
      problem,
      begun.pose,
      begun.scene,
    );
    if (candidate !== null) {
      let warmed: IPoseState = readState(problem, candidate, undefined, true);
      const gathered: number = solids === null
        ? ranks.filter(({ phase }) => phase <= 2).length
        : 0;
      // A coupled turn can disturb an earlier pin as the chain folds. Restore
      // the stronger ranks before judging this start, within the same budget.
      while (
        !comparePoses(warmed, begun, gathered) &&
        warmed.misses[open]!.sum < begun.misses[open]!.sum &&
        restored < limit
      ) {
        const held: number = warmed.misses.findIndex(
          ({ sum }, rank: number): boolean => sum > begun.misses[rank]!.sum,
        );
        if (held < 0 || held >= open) break;
        ++restored;
        const back = takeStaged(
          stepRanks(problem, warmed, 1, (_, rank) => rank >= open),
          problem.findings,
        );
        if (back === null) break;
        const next: IPoseState = readState(
          problem,
          movePose(problem, warmed.pose, back.step),
          undefined,
          true,
        );
        if (next.misses[held]!.most >= warmed.misses[held]!.most) break;
        warmed = next;
      }
      // A pin follows a curved path in joint space. Judge its restored pose
      // here, as a straight interpolation of the angles would break the pin.
      if (!warmed.findings.length && comparePoses(warmed, begun, gathered)) begun = warmed;
      if (atRest(problem, begun)) return { state: begun, rounds: restored, stopped: "settled", eased: true };
    }
  }

  // What no pose can meet is known before the first step, so no round goes into a try to meet it.
  const beyond: NonNullable<IPoseProblem["beyond"]> = findBeyond(
    problem,
    begun,
  );
  if (beyond.size > 0)
    return searchBeyond({ ...problem, beyond }, begun, restored);

  // A pin that requires breaking a key has no solution with every
  // wish gathered. Keep the same joint costs across the first fold.
  const shared = keepPosture.beforeFold(problem, begun, open);
  if (shared !== problem) {
    const held = readState(shared, begun.pose, undefined, true);
    const steps = solveSteps(shared, held, limit - restored, undefined, true);
    const ended = searchOn(
      shared,
      held,
      { ...steps, rounds: restored + steps.rounds },
      isPosed(problem),
    );
    return {
      ...ended,
      state: readState(problem, ended.state.pose, undefined, true),
    };
  }

  // A former answer that already misses a joint wish sits on the solved
  // branch of a rank conflict. Keep the same joint costs and start ranked
  // steps directly instead of spending direct and homotopy rounds trying to
  // satisfy every rank at once.
  if (props.former !== undefined) {
    const kept = keepPosture(problem, begun);
    if (kept !== problem) {
      const held = readState(kept, begun.pose, undefined, true);
      const steps = solveSteps(kept, held, limit - restored, undefined, true);
      const ended = searchOn(
        kept,
        held,
        { ...steps, rounds: restored + steps.rounds },
        isPosed(problem),
      );
      const plain = readState(problem, ended.state.pose, undefined, true);
      if (plain.misses[kept.posture!.rank]!.most > 1)
        return { ...ended, state: plain };
    }
  }

  const { rounds, state, nearest, met, fixed, contradicts } = tryDirect(
    problem,
    begun,
    limit - restored,
    undefined,
    limit - restored,
    from,
  );
  const spent: number = restored + rounds;
  if (state !== null)
    return { state, rounds: spent, stopped: "settled", eased: true };
  // A pose that meets every wish is no lost way. The ranked steps ease it as far as the rounds allow.
  if (met !== undefined) {
    if (atRest(problem, met)) return { state: met, rounds: spent, stopped: "settled", eased: true };
    const eased: ISolvedSteps = solveSteps(problem, met, limit - spent);
    return { ...eased, rounds: spent + eased.rounds };
  }
  // Parts of the way would all contradict each other as the whole one does.
  if (contradicts === true) return searchBeyond(problem, begun, spent);

  const stated: boolean = isPosed(problem);
  const solved: ISolvedSteps = nearest !== undefined
    ? {
        state: nearest,
        rounds: 0,
        stopped: "rounds",
        eased: false,
        contradicts: true,
        ...(fixed && { fixed }),
      }
    : stated
      ? followBase(problem, begun, limit - spent)
      : solveSteps(problem, begun, limit - spent, undefined, false, true);
  return shareOut(
    problem,
    begun,
    { ...solved, rounds: spent + solved.rounds },
    stated,
  );
}

/** List the wishes for a place that no pose can meet, by what a pose misses. */
function findBeyond(
  problem: IPoseProblem,
  state: IPoseState,
): NonNullable<IPoseProblem["beyond"]> {
  const { ground, ranks } = problem;
  const misses: boolean = state.misses.some(({ most }, rank: number): boolean =>
    most > 1 && (ranks[rank]!.phase === 1 || ranks[rank]!.phase === 2),
  );
  return new Map(
    misses
      ? proveMisses(problem, state, "individual").flatMap(({ statement, toward }) =>
          placeOfAsk(ground.asks.get(statement)![0]!) === null
            ? []
            : [[statement, toward ?? null] as const],
        )
      : [],
  );
}

/** Search the nearest pose to wishes that no pose can meet together. The ranks count from the first step. */
function searchBeyond(
  problem: IPoseProblem,
  begun: IPoseState,
  spent: number,
): ISolvedSteps {
  if (problem.beyond?.size === 1 && problem.freedoms.length === 2 && spent < problem.props.rounds) {
    const folded = foldPins(problem, begun, 1);
    if (folded?.state)
      return { state: folded.state, rounds: spent + folded.rounds, stopped: "settled", eased: false };
    spent += folded?.rounds ?? 0;
  }
  const solved: ISolvedSteps = solveSteps(
    problem,
    begun,
    problem.props.rounds - spent,
    undefined,
    true,
    true,
  );
  return shareOut(
    problem,
    begun,
    { ...solved, rounds: spent + solved.rounds },
    isPosed(problem),
  );
}

/**
 * Whether the search begins at a posture that somebody stated, so that it may not end in another one.
 *
 * Only turns have separate postures for one place. A shift or a slide goes straight, so one that is
 * stated says nothing of a chain that hangs on it and only rests.
 */
function isPosed({ freedoms }: IPoseProblem): boolean {
  return freedoms.some(
    ({ habit, kind }) => !habit && (kind === "turn" || kind === "spin"),
  );
}

/**
 * Let the ranks share out what wishes that contradict each other leave, and go on from there.
 *
 * @param begun Where the whole search began.
 * @param stated Whether the pose keeps to stated values.
 */
function shareOut(
  problem: IPoseProblem,
  begun: IPoseState,
  found: ISolvedSteps,
  stated: boolean,
): ISolvedSteps {
  const { rounds, stopped, eased } = found;
  const limit: number = problem.props.rounds;
  const plain: IPoseState = found.shared === undefined
    ? found.state
    : readState(problem, found.state.pose, undefined, true);
  // Wishes that contradict each other are no lost way. The ranks share out what is left from there.
  const kept: IPoseProblem = keepPosture(problem, plain);
  if (kept === problem && found.contradicts !== true)
    return searchOn(problem, begun, { state: plain, rounds, stopped, eased }, stated);

  const shared: IPoseProblem = kept === problem
    ? problem
    : (found.shared ?? kept);
  let parted: ISolvedSteps = found;
  if (shared !== found.shared || found.contradicts === true) {
    const from: IPoseState = shared === problem
      ? plain
      : shared === found.shared
        ? found.state
        : readState(shared, plain.pose, undefined, true);
    // Where the stronger wishes decide what is missed and the posture is kept already, a further round changes nothing.
    const isShared: boolean = found.fixed === true &&
      from.misses.every(({ sum }, rank) => sum <= plain.misses[rank]!.sum + MET * MET);
    parted = isShared
      ? { state: from, rounds: 0, stopped: "settled", eased: true }
      : solveSteps(shared, from, limit - rounds, undefined, true);
    parted = { ...parted, rounds: rounds + parted.rounds };
  }
  const ended: ISolvedSteps = searchOn(shared, begun, parted, stated);
  return {
    state: shared === problem
      ? ended.state
      : readState(problem, ended.state.pose, undefined, true),
    rounds: ended.rounds,
    stopped: ended.stopped,
    eased: ended.eased,
  };
}

/**
 * Go on from what the steps have found.
 *
 * @param begun Where the whole search began.
 * @param stated Whether the pose keeps to stated values.
 */
function searchOn(
  problem: IPoseProblem,
  begun: IPoseState,
  found: ISolvedSteps,
  stated: boolean,
): ISolvedSteps {
  const { props, freedoms, ranks } = problem;
  const { rounds: limit, solids } = props;
  let first: ISolvedSteps = found;
  // A proof belongs to its rows at this pose. They still count in every
  // comparison, but cannot rule out a better pose for another wish.
  let proven: ReadonlySet<IPoseRow> | undefined;
  const misses = (by: number = 1): boolean => first.state.misses.some(
    ({ most }, rank) => most > by && (ranks[rank]!.phase === 1 || ranks[rank]!.phase === 2) &&
      (!proven || first.state.rows[rank]!.some((row) =>
        !row.implied && !proven!.has(row) && Math.abs(rowError(row)) > by)),
  );
  if (!misses(MET) || first.rounds >= limit) return first;
  if (misses()) {
    proven = provenRows(problem, first.state);
    if (!misses()) return first;
  }
  // Steps follow slopes, so where these end a curve can still lead on. That holds within the tolerance
  // too. A knee opens with the root of the way, so one that waits until the tolerance is used up jumps.
  while (first.stopped === "settled" && first.rounds < limit && misses(MET)) {
    const left = leaveSaddle(
      problem,
      first.state,
      limit - first.rounds,
      false,
      proven,
    );
    const rounds: number = first.rounds + left.rounds;
    if (left.state === null) {
      first =
        { ...first, rounds, stopped: left.promised ? "stalled" : "settled" };
      break;
    }
    const next: ISolvedSteps = solveSteps(
      problem,
      left.state,
      limit - rounds,
      undefined,
      problem.posture !== undefined,
    );
    first = { ...next, rounds: rounds + next.rounds };
    if (proven) proven = provenRows(problem, next.state);
  }
  if (stated || !misses() || first.rounds >= limit) return first;
  if (solids !== null && props.kept.length > 0) {
    const projected = projectContacts(
      problem,
      begun,
      first,
      proven !== undefined,
    );
    if (projected.state !== first.state || projected.rounds >= limit)
      return projected;
    first = projected;
  }

  // Keep the progress already made. The midpoint can itself be straight in a
  // symmetric range, so use the interior of one trust step in that case.
  const { box, pose } = first.state;
  const middle: Float64Array = Float64Array.from(freedoms, (
    { kind, step }, index: number,
  ): number => {
    if (kind !== "turn" && kind !== "slide") return 0;
    const low: number = box.least[index]!;
    const high: number = box.most[index]!;
    if (low === -Infinity || high === Infinity) return 0;
    if (low === -high) return Math.min(high, step) / 2;
    return (low + high) / 2;
  });
  if (middle.every((change: number): boolean => change === 0)) return first;
  let seed: IPoseState = readState(
    problem,
    movePose(problem, pose, middle),
    undefined,
    true,
  );
  // A nearest point at the pivot can stay fixed even at midrange. If a whole
  // trust step predicts negligible change, compare both ends of the range.
  if (solids !== null && first.state.rows.some((rows) => rows.some(
    ({ pair, upper, change }) => pair >= 0 && upper < -1 &&
      change.every((slope, i) => Math.abs(slope) * freedoms[i]!.step <= MET),
  ))) {
    for (const end of [box.most, box.least]) {
      const step = end.map((value, i) => middle[i] === 0 ? 0 : value);
      if (step.every((value) => value === 0)) continue;
      const trial = readState(
        problem,
        movePose(problem, pose, step),
        undefined,
        true,
      );
      if (comparePoses(trial, seed, 0)) seed = trial;
    }
  }
  const second: ISolvedSteps = solveSteps(problem, seed, limit - first.rounds);
  const best: ISolvedSteps = !second.state.findings.length && comparePoses(second.state, first.state, 0) &&
    clearSweep(problem, pose, second.state.pose, first.state)
    ? second
    : first;
  return { ...best, rounds: first.rounds + second.rounds };
}

function provenRows(
  problem: IPoseProblem,
  state: IPoseState,
): ReadonlySet<IPoseRow> | undefined {
  const proofs = proveMisses(problem, state, "individual");
  return proofs.length === 0
    ? undefined
    : new Set(proofs.flatMap(({ rows }) => rows));
}

/** A contact projection must restore every row that still has a solution. */
function restored(
  problem: IPoseProblem,
  state: IPoseState,
  hadProof: boolean,
): boolean {
  if (state.misses.every(({ most }) => most <= MET)) return true;
  if (!hadProof) return false;
  const proven = provenRows(problem, state);
  return proven !== undefined && state.rows.every((rows) => rows.every((row) =>
    row.implied || proven.has(row) || Math.abs(rowError(row)) <= MET));
}

/**
 * A shared joint can stop against one contact with another still out of reach.
 * Try the opposite fold before spending the rest of the budget at that stop.
 * Keep shared axes central and move independent ones to the end farther from
 * rest. A projection takes the shortest step back to the original constraints,
 * without pulling a free turn back through the obstacle toward rest.
 */
function projectContacts(
  problem: IPoseProblem,
  begun: IPoseState,
  first: ISolvedSteps,
  hadProof: boolean,
): ISolvedSteps {
  const { props, freedoms, bodyIndex } = problem;
  const contacts = first.state.rows.flat().filter(
    ({ directUpper }) => directUpper !== undefined,
  );
  if (contacts.length < 2 || !contacts.some(({ upper }) => upper < -1))
    return first;
  const uses = new Int32Array(freedoms.length);
  let start: number | undefined;
  for (const { statement } of contacts) {
    const goal = props.staging.statements[statement]!;
    const approach = approachOf(goal);
    if (
      approach === null || approach.from === null || approach.own.length > 0 ||
      (start !== undefined && start !== approach.from)
    ) return first;
    start = approach.from;
    for (const { body, coordinates } of goal.coordinates) {
      const columns = bodyIndex?.get(body)?.columns;
      if (columns === undefined) continue;
      for (const coordinate of coordinates) {
        const index = columns[coordinate]!;
        if (index >= 0) ++uses[index]!;
      }
    }
  }
  const opening = props.kept.find(({ moment }) => moment === start)?.pose;
  if (
    opening === undefined ||
    !uses.some((count) => count > 1) ||
    !problem.bodies.every(({ body }) => opening.bodies.some((one) => one.body === body))
  ) return first;
  let folds: boolean = false;
  const delta = Float64Array.from(freedoms, ({ kind }, index) => {
    if (kind !== "turn" || uses[index] === 0) return 0;
    const low = begun.box.least[index]!;
    const high = begun.box.most[index]!;
    if (low === -Infinity || high === Infinity) return 0;
    if (uses[index]! > 1 || -low === high) return (low + high) / 2;
    folds = true;
    return -low > high ? low : high;
  });
  if (!folds) return first;
  const reachable = (candidate: IPoseState): boolean =>
    comparePoses(candidate, first.state, 0) &&
    clearSweep(
      problem,
      movePose(problem, begun.pose, departPose(problem, opening, begun.pose)),
      candidate.pose,
    );
  let state = readState(
    problem,
    movePose(problem, begun.pose, delta),
    undefined,
    true,
  );
  let rounds = first.rounds;
  // A fold at the end of a range can already meet every contact.
  // Its nearly flat slopes can send a redundant correction to the
  // opposite stop. Check the entire approach before accepting it.
  if (!state.findings.length && state.misses.every(({ most }) => most <= MET) && reachable(state))
    return { state, rounds, stopped: "settled", eased: false };
  while (rounds < props.rounds) {
    ++rounds;
    const correction = takeStaged(
      stepRanks(problem, state, 1, () => false),
      problem.findings,
    );
    if (correction === null) break;
    const next = readState(
      problem,
      movePose(problem, state.pose, correction.step),
      undefined,
      true,
    );
    if (next.findings.length) break;
    if (restored(problem, next, hadProof)) {
      if (reachable(next))
        return { state: next, rounds, stopped: "settled", eased: false };
      break;
    }
    // Restoring a stronger separation can temporarily increase a lower wish's miss.
    if (!comparePoses(next, state, 0)) break;
    state = next;
  }
  return { ...first, rounds };
}

/**
 * Certify a range restart against kept pairs, including those distant at either end.
 *
 * A pair that is too near where the sweep begins has no clear way out. It only has to be clear at the
 * end, which the comparison of both poses decides, so the sweep is asked for all others.
 *
 * @param stuck The state at the begin when that can be such a pose.
 */
function clearSweep(
  problem: IPoseProblem,
  from: IAutoMovieResolvedPose,
  to: IAutoMovieResolvedPose,
  stuck?: IPoseState,
): boolean {
  const { solids, staging, rounds } = problem.props;
  if (solids === null) return true;
  const { bodies, first } = solids;
  const inside: ReadonlySet<number> = new Set(
    stuck?.rows.flatMap((rows) =>
      rows.filter(({ pair, lower }) => pair >= 0 && lower > 1).map(
        ({ pair }) => pair,
      ),
    ),
  );
  const pairs = solids.pairs.filter(({ statement }, index) =>
    !inside.has(index) && (statement === null || staging.statements[statement]?.statement.type !== "goal"),
  );
  if (pairs.length === 0) return true;
  const step = departPose(problem, to, from);
  const travel = new Float64Array(3 * bodies.links.length);
  // Interpolate the settled coordinates, including followers. Bound the local
  // path of each link by the sum of its slides and turns about its parent.
  const changes = from.bodies.map(({ body, values }, index) => {
    const start = first[body]!;
    const end = to.bodies[index]!.values;
    const rig = staging.bodies[body]!.rig;
    return values.map((value, i) => {
      const { link, unit } = rig.coordinates[i]!;
      const delta = end[i]! - value;
      if (start >= 0 && link >= 0) {
        const base = 3 * (start + link);
        if (unit === "deg")
          travel[base + 1]! += Math.abs(delta) * (Math.PI / 180);
        else {
          travel[base]! += Math.abs(delta);
          // A slide following a turn displaces the link origin from its pivot.
          travel[base + 2]! += Math.max(Math.abs(value), Math.abs(end[i]!));
        }
      }
      return delta;
    });
  });
  for (const { body, root, first: offset } of problem.bodies) {
    if (!root || first[body]! < 0) continue;
    const base = 3 * first[body]!;
    for (let axis = 0; axis < 3; ++axis) {
      travel[base]! += Math.abs(step[offset + axis]!);
      travel[base + 1]! += Math.abs(step[offset + 3 + axis]!);
    }
  }
  // Add back the proof allowance so a clear result guarantees the actual gap.
  const slack = staging.staging.tolerance.distance;
  const proof = AutoMoviePhysicsClearanceProof.prove({
    bodies,
    pairs: pairs.map(({ pair }) => ({ ...pair, gap: pair.gap + slack })),
    domain: [{ from: 0, to: 1 }],
    place: (at, out) => {
      const t = at[0]!;
      const moved = movePose(problem, from, step.map((value) => value * t));
      const pose = {
        bodies: moved.bodies.map((one, index) => ({
          ...one,
          values: from.bodies[index]!.values.map((value, i) => value + changes[index]![i]! * t),
        })),
      };
      const { links } = sweepScene(problem.ground, pose, []).placing;
      first.forEach((start, body) => {
        if (start >= 0 && links[body]) out.set(links[body].frames, 7 * start);
      });
    },
    vary: (a, b, out) => {
      const span = Math.abs(b[0]! - a[0]!);
      travel.forEach((value, i) => { out[i] = i % 3 === 2 ? value : value * span; });
    },
    // Along a linear coordinate segment each slide has constant speed.
    // Successive local turns rotate each other's axes, so the sum of the
    // pairwise speed products is bounded by the squared total angular speed.
    bend: (_, __, out) => {
      for (let link = 0; link < bodies.links.length; ++link) {
        const turn = travel[3 * link + 1]!;
        out[4 * link] = travel[3 * link]!;
        out[4 * link + 1] = 0;
        out[4 * link + 2] = turn;
        out[4 * link + 3] = turn * turn;
      }
    },
    slack,
    resolution: Float64Array.of(1 / rounds),
    until: "first",
    most: rounds,
  });
  return proof.success && proof.value.every(({ type }) => type === "clear");
}
