import type { AutoMovieCorePhysicsGjkTypes } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareHumanArmSweepHalfStepCarry } from "../clearance/prepareHumanArmSweepHalfStepCarry";

/**
 * Cast each solid's sampled vertices in the obstacle's first frame
 * (Schulman et al. 2014, section IV-B). A fixed obstacle needs no carry.
 * With a constant layout, a pair of frames is a contiguous slice of the
 * whole cast. Keep vertex order for the GJK support tie break. The hull
 * contains the vertex chords. A nonlinear sweep needs an independent
 * bound on their deviation, as in IPC Toolkit's nonlinear_ccd.cpp.
 */
export function castHumanArmLink(
  carries: readonly ReturnType<typeof prepareHumanArmSweepHalfStepCarry>[] | undefined,
  steps: readonly (readonly AutoMovieCorePhysicsGjkTypes.ISolid[] | undefined)[],
  from: number,
  through: number,
  whole?: readonly AutoMovieCorePhysicsGjkTypes.ISolid[],
): AutoMovieCorePhysicsGjkTypes.ISolid[] {
  const first: readonly AutoMovieCorePhysicsGjkTypes.ISolid[] = steps[from] ??
    [];
  return first.map(
    (
      solid: AutoMovieCorePhysicsGjkTypes.ISolid,
      i: number,
    ): AutoMovieCorePhysicsGjkTypes.ISolid => {
      if (whole !== undefined) {
        const width: number = solid.points.length;
        return {
          radius: solid.radius,
          points: whole[i]!.points.slice(from * width, (through + 1) * width),
        };
      }
      const points: IAutoMovieVector3[] = [];
      let radius: number = 0;
      for (let j: number = from; j <= through; ++j) {
        const at: AutoMovieCorePhysicsGjkTypes.ISolid | undefined = steps[j]?.[i];
        if (at === undefined) continue;
        radius = Math.max(radius, at.radius);
        const carry: ReturnType<typeof prepareHumanArmSweepHalfStepCarry> | undefined =
          carries?.[j];
        if (carry === undefined) {
          for (const p of at.points) points.push(p);
        } else {
          for (const p of at.points) points.push(carry(p).point);
        }
      }
      return { points, radius };
    },
  );
}
