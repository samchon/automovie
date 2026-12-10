import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IQuadrupedForeAttachment } from "./IQuadrupedForeAttachment";
import type { IQuadrupedForeSolution } from "./IQuadrupedForeSolution";
import { QUADRUPED_SCAPULA_RANGE } from "./QUADRUPED_SCAPULA_RANGE";
import { glenoidQuadrupedScapula } from "./glenoidQuadrupedScapula";
import { leastQuadrupedScapula } from "./leastQuadrupedScapula";

/**
 * Fit a sagittal fore limb allowing the scapula to protect humeral flexion.
 *
 * The candidate turns are the endpoints of the scapula's motion, the reach
 * circle about the moving shoulder, and a circle about the moving elbow at
 * each humeral limit. Each circle intersects the corresponding pivot-centred
 * orbit by the law of cosines. A candidate must pass the original limb solve
 * on its anatomical bend branch, since the circle alone has both branches.
 * Between crossings the planar branch cannot enter or leave the flexion or
 * reach band. Test the crossings themselves, and if roundoff displaces one,
 * refine from a feasible point inside the adjacent interval.
 *
 * @param input The geometry and limits at the selected body height.
 * @param solve Fit the existing limb at the candidate shoulder, returning its
 * five controls, or undefined when there is no reachable exact solution.
 * @returns The least turn with a solved limb, or undefined.
 */
export function solveQuadrupedForeAttachment(
  input: IQuadrupedForeAttachment,
  solve: (shoulder: IAutoMovieVector3) => readonly IAutoMovieVector3[] | undefined,
): IQuadrupedForeSolution | undefined {
  const { joint, target, height, reach, margin, upper, flexion } = input;
  // The circle construction requires a sagittal target. Floating-point
  // placement error is smaller than a quarter of the reach margin.
  if (Math.abs(target.x - joint.glenoid.x) > margin / 4) return undefined;
  const degree: number = AutoMovieArchetypeUnits.DEGREE;
  const nominal: number = leastQuadrupedScapula(joint, target, reach, height, margin);
  const original: IQuadrupedForeSolution | undefined = at(nominal);
  if (original !== undefined) return original;
  const bound: number = QUADRUPED_SCAPULA_RANGE * degree / 2;
  const lower: number = input.lowerLength;
  const fromY: number = joint.glenoid.y - joint.pivot.y;
  const fromZ: number = joint.glenoid.z - joint.pivot.z;
  const toY: number = target.y - joint.pivot.y - height;
  const toZ: number = target.z - joint.pivot.z;
  const candidates: number[] = [0, -bound, bound];
  for (const distance of [reach.minimum + margin, reach.maximum - margin])
    crossings(fromY, fromZ, distance);
  for (const limit of [flexion.min, flexion.max]) {
    const sine: number = Math.sin(limit * degree);
    const cosine: number = Math.cos(limit * degree);
    crossings(
      fromY + upper.y * cosine - upper.z * sine,
      fromZ + upper.y * sine + upper.z * cosine,
      lower,
    );
  }
  let best: IQuadrupedForeSolution | undefined;
  for (const direction of [-1, 1]) {
    const ordered: number[] = candidates
      .filter((turn: number): boolean => turn * direction >= 0)
      .sort((a: number, b: number): number => direction * (a - b));
    const found: IQuadrupedForeSolution | undefined = closest(ordered);
    if (
      found !== undefined &&
      (best === undefined || Math.abs(found.turn) < Math.abs(best.turn))
    )
      best = found;
  }
  return best;

  /** Read one side of the turn range in order of increasing displacement. */
  function closest(
    ordered: readonly number[],
  ): IQuadrupedForeSolution | undefined {
    for (let i: number = 0; i < ordered.length; ++i) {
      const edge: number = ordered[i]!;
      const actual: IQuadrupedForeSolution | undefined = at(edge);
      if (actual !== undefined) return actual;
      const next: number | undefined = ordered[i + 1];
      if (next === undefined || next === edge) continue;
      const middle: number = (edge + next) / 2;
      if (middle === edge || middle === next) continue;
      let feasible: IQuadrupedForeSolution | undefined = at(middle);
      if (feasible === undefined) continue;
      AutoMovieEngineMath.bracketedBisection(
        (turn: number): boolean => {
          const candidate: IQuadrupedForeSolution | undefined = at(turn);
          if (candidate === undefined) return false;
          feasible = candidate;
          return true;
        },
        middle,
        edge,
        Number.MIN_VALUE,
      );
      return feasible;
    }
    return undefined;
  }

  /** Validate the actual branch's humerus relative to its rotated parent. */
  function at(turn: number): IQuadrupedForeSolution | undefined {
    const shoulder: IAutoMovieVector3 = glenoidQuadrupedScapula(joint, turn);
    const points: readonly IAutoMovieVector3[] | undefined = solve({
      ...shoulder,
      y: shoulder.y + height,
    });
    if (points === undefined) return undefined;
    const y: number = points[1]!.y - points[0]!.y;
    const z: number = points[1]!.z - points[0]!.z;
    const absolute: number = Math.atan2(
      upper.y * z - upper.z * y,
      upper.y * y + upper.z * z,
    );
    const degrees: number = (absolute - turn) / degree;
    return degrees >= flexion.min && degrees <= flexion.max
      ? { turn, points }
      : undefined;
  }

  /** Append the two crossings of one pivot orbit and goal circle. */
  function crossings(y: number, z: number, radius: number): void {
    const a: number = Math.hypot(y, z);
    const b: number = Math.hypot(toY, toZ);
    if (a <= 0 || b <= 0 || radius <= 0) return;
    const cosine: number = (a * a + b * b - radius * radius) / (2 * a * b);
    if (cosine < -1 || cosine > 1) return;
    const centre: number = Math.atan2(y * toZ - z * toY, y * toY + z * toZ);
    const half: number = Math.acos(cosine);
    for (const root of [centre - half, centre + half]) {
      const turn: number = Math.atan2(Math.sin(root), Math.cos(root));
      if (Math.abs(turn) > bound) continue;
      candidates.push(turn);
    }
  }
}
