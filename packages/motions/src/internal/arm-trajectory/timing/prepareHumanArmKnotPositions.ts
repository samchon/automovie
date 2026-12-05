import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  IHumanQuinticSegmentBoundary,
} from "../../posture-curves/quintic/IHumanQuinticSegmentBoundary";
import { humanQuinticSegmentPrepare } from "../../posture-curves/quintic/humanQuinticSegmentPrepare";
import {
  prepareHumanQuinticSegmentPosition,
} from "../../posture-curves/quintic/prepareHumanQuinticSegmentPosition";
import type { IHumanArmTrajectoryKnotPosition } from "./IHumanArmTrajectoryKnotPosition";

/*
 * An arms' trajectory optimised on few knots and constrained on the whole frame
 * grid: the change of variables between the two.
 *
 * Each knot carries its own position, velocity and acceleration, and two
 * neighbouring knots are joined by the minimum-jerk quintic that meets both
 * knots' three (Flash and Hogan 1985; `basis`), so the trajectory is C2 at every
 * knot by construction and linear in the knots' values: each grid instant's
 * coordinates are a weighted sum of its segment's two knots' six values (`x_g =
 * sum W[g][j, b] x_(j, b)`), and the subproblem on the knots stays banded. So
 * the model is evaluated and linearised at every grid instant, as a frame-grid
 * trajectory's is, and the resulting subproblem in the grid's steps is carried
 * onto the knots' by that linear map: `P_k = W' P W`, `q_k = W' q`, and each
 * row's coefficients times `W`. The optimiser then moves the knots alone
 * (TrajOpt plans an arm on eleven timesteps, Schulman et al. 2013, section VI),
 * while every constraint the film can show is a row of its subproblem, so what
 * it returns as feasible is feasible on the grid and nothing is refined or
 * solved again.
 */

/**
 * Prepare the quintics through given position, velocity and acceleration
 * boundary values.
 *
 * A position sample reads only the active segment's coefficients (Flash and
 * Hogan 1985).
 *
 * @param knots The knots' seconds, ascending.
 * @returns The preparation of the reader of the position and knot at a
 *   second on the trajectory, at the coordinates, the velocities and the
 *   accelerations at each knot.
 */
export function prepareHumanArmKnotPositions(
  knots: readonly number[],
): (
  x: readonly (readonly number[])[],
  velocities: readonly (readonly number[])[],
  accelerations: readonly (readonly number[])[],
) => (t: number) => IHumanArmTrajectoryKnotPosition {
  const last: number = knots.length - 1;
  const segmentAt: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareSegment(
      knots.length,
      (index: number): number => knots[index]!,
      "next",
    );
  return (
    x: readonly (readonly number[])[],
    velocities: readonly (readonly number[])[],
    accelerations: readonly (readonly number[])[],
  ): ((t: number) => IHumanArmTrajectoryKnotPosition) => {
    function boundary(k: number): IHumanQuinticSegmentBoundary {
      return {
        position: x[k]!,
        velocity: velocities[k]!,
        acceleration: accelerations[k]!,
      };
    }
    const segments: readonly ReturnType<
      typeof prepareHumanQuinticSegmentPosition
    >[] = knots
      .slice(1)
      .map(
        (
          end: number,
          k: number,
        ): ReturnType<typeof prepareHumanQuinticSegmentPosition> =>
          prepareHumanQuinticSegmentPosition(
            humanQuinticSegmentPrepare(
              boundary(k),
              boundary(k + 1),
              end - knots[k]!,
            ),
          ),
      );
    return (t: number): IHumanArmTrajectoryKnotPosition => {
      if (t <= knots[0]!) return { knot: 0, coordinates: [...x[0]!] };
      if (t >= knots[last]!)
        return { knot: last, coordinates: [...x[last]!] };
      const knot: number = segmentAt(t);
      const into: number = t - knots[knot]!;
      return {
        knot,
        coordinates: into === 0 ? [...x[knot]!] : segments[knot]!(into),
      };
    };
  };
}
