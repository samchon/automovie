import type { IAutoMovieResolvedPose } from "@automovie/interface";
import { AutoMoviePhysicsClearanceProof } from "@automovie/physics";

import { takeStaged } from "../staged-answers/takeStaged";
import { sweepScene } from "../statement-measuring/sweepScene";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseState } from "./IPoseState";
import type { ISolvedSteps } from "./ISolvedSteps";
import { MET } from "./MET";
import { beginPose } from "./beginPose";
import { comparePoses } from "./comparePoses";
import { departPose } from "./departPose";
import { followBase } from "./followBase";
import { movePose } from "./movePose";
import { proveMisses } from "./proveMisses";
import { readState } from "./readState";
import { solveSteps } from "./solveSteps";
import { stepRanks } from "./stepRanks";
import { tryDirect } from "./tryDirect";
import { warmPose } from "./warmPose";

/**
 * Search the pose by the least work that finds it.
 *
 * One small matrix for each round serves as long as every wish can be met. Where it cannot,
 * the ranks decide, and from a stated pose the target is followed in parts. An unstated
 * pose can leave a stationary miss by bending inside the available joint ranges.
 */
export function searchPose(problem: IPoseProblem): ISolvedSteps {
  const { props, freedoms, ranks } = problem;
  const { rounds: limit, solids } = props;
  let begun: IPoseState = readState(problem, beginPose(problem), undefined, true);
  if (freedoms.length === 0 || limit <= 0)
    return { state: begun, rounds: 0, settled: true, eased: true };

  // A guess can itself be fully extended. Only a missed wish justifies a new start.
  let restored: number = 0;
  const open: number = begun.misses.findIndex(({ most }, rank: number): boolean =>
    ranks[rank]!.phase <= 2 && most > 1,
  );
  if (problem.joints.length === 0 && open >= 0) {
    const candidate: IAutoMovieResolvedPose | null = warmPose(problem, begun.pose);
    if (candidate !== null) {
      let warmed: IPoseState = readState(problem, candidate, undefined, true);
      const gathered: number = solids === null ? ranks.filter(({ phase }) => phase <= 2).length : 0;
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
        const back = takeStaged(stepRanks(problem, warmed, 1, open), problem.findings);
        if (back === null) break;
        const next: IPoseState = readState(
          problem, movePose(problem, warmed.pose, back.step), undefined, true,
        );
        if (next.misses[held]!.most >= warmed.misses[held]!.most) break;
        warmed = next;
      }
      // A pin follows a curved path in joint space. Judge its restored pose
      // here, as a straight interpolation of the angles would break the pin.
      if (comparePoses(warmed, begun, gathered)) begun = warmed;
    }
  }

  const { rounds, state } = tryDirect(problem, begun, limit - restored);
  const spent: number = restored + rounds;
  if (state !== null)
    return { state, rounds: spent, settled: true, eased: true };

  const stated: boolean = freedoms.some(({ habit }) => !habit);
  const solved: ISolvedSteps = stated
    ? followBase(problem, begun, limit - spent)
    : solveSteps(problem, begun, limit - spent);
  const first: ISolvedSteps = { ...solved, rounds: spent + solved.rounds };
  const misses: boolean = first.state.misses.some(
    ({ most }, rank: number): boolean => most > 1 && (ranks[rank]!.phase === 1 || ranks[rank]!.phase === 2),
  );
  if (stated || !misses || first.rounds >= limit) return first;
  if (proveMisses(problem, first.state).length > 0) return first;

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
    if (low === -high && kind === "turn") return Math.min(high, step) / 2;
    return (low + high) / 2;
  });
  if (middle.every((change: number): boolean => change === 0)) return first;
  let seed: IPoseState = readState(problem, movePose(problem, pose, middle), undefined, true);
  // A nearest point at the pivot can stay fixed even at midrange. If a whole
  // trust step predicts negligible change, compare both ends of the range.
  if (solids !== null && first.state.rows.some((rows) => rows.some(
    ({ pair, upper, change }) => pair >= 0 && upper < -1 &&
      change.every((slope, i) => Math.abs(slope) * freedoms[i]!.step <= MET),
  ))) {
    for (const end of [box.most, box.least]) {
      const step = end.map((value, i) => middle[i] === 0 ? 0 : value);
      if (step.every((value) => value === 0)) continue;
      const trial = readState(problem, movePose(problem, pose, step), undefined, true);
      if (comparePoses(trial, seed, 0)) seed = trial;
    }
  }
  const second: ISolvedSteps = solveSteps(problem, seed, limit - first.rounds);
  const best: ISolvedSteps = comparePoses(second.state, first.state, 0) &&
    clearSweep(problem, pose, second.state.pose)
    ? second
    : first;
  return { ...best, rounds: first.rounds + second.rounds };
}

/** Certify a range restart against kept pairs, including those distant at either end. */
function clearSweep(
  problem: IPoseProblem,
  from: IAutoMovieResolvedPose,
  to: IAutoMovieResolvedPose,
): boolean {
  const { solids, staging, rounds } = problem.props;
  if (solids === null) return true;
  const { bodies, first } = solids;
  const pairs = solids.pairs.filter(({ statement }) =>
    statement === null || staging.statements[statement]?.statement.type !== "goal",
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
        if (unit === "deg") travel[base + 1]! += Math.abs(delta) * (Math.PI / 180);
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
    slack,
    resolution: Float64Array.of(1 / rounds),
    until: "first",
    most: rounds,
  });
  return proof.success && proof.value.every(({ type }) => type === "clear");
}
