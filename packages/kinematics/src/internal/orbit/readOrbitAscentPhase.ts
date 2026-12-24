import {
  AutoMovieGeometryKeyframeSearch,
  AutoMovieGeometryGravity as Gravity,
} from "@automovie/geometry";
import { AutoMoviePhysicsTrajectory as Trajectory } from "@automovie/physics";

import type { IOrbitAscentFlight } from "./IOrbitAscentFlight";
import type { IOrbitAscentPhase } from "./IOrbitAscentPhase";
import { prepareOrbitAscentVerticalBurn } from "./prepareOrbitAscentVerticalBurn";

/** Prepare a reader of one phase's flight by the seconds since the phase began. */
export function readOrbitAscentPhase(
  phase: IOrbitAscentPhase,
): (
  t: number,
) => IOrbitAscentFlight {
  switch (phase.type) {
    case "vertical":
      return prepareOrbitAscentVerticalBurn(phase.burn, phase.initial);
    case "coast": {
      const { distance, height, ahead, up } = phase.initial;
      return (t: number): IOrbitAscentFlight => ({
        distance: distance + ahead * t,
        height: height + (up - (Gravity.STANDARD * t) / 2) * t,
        ahead,
        up: up - Gravity.STANDARD * t,
      });
    }
    case "steered": {
      const { knots } = phase;
      const locate: (t: number) => number = AutoMovieGeometryKeyframeSearch.prepareSegment(
        knots.length / 9,
        (index: number): number => knots[index * 9]!,
        "next",
      );
      return (t: number): IOrbitAscentFlight => {
        const row: number = locate(t) * 9;
        const [distance, height, ahead, up] = Trajectory.prepareInterval({
          start: knots[row]!, end: knots[row + 9]!,
          startState: [...knots.subarray(row + 1, row + 5)], endState: [...knots.subarray(row + 10, row + 14)],
          first: [...knots.subarray(row + 5, row + 9)], last: [...knots.subarray(row + 14, row + 18)],
        })(t, 0, 4);
        return { distance: distance!, height: height!, ahead: ahead!, up: up! };
      };
    }
  }
}
