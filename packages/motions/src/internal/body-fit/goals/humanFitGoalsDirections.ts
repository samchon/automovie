import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanFitGoals,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Unit projection directions of a positional centre goal.
 * Parameter target: The positional goal.
 * Returns: Unit world directions, preserving their given order.
 * If an explicit direction is zero or non-finite.
 */
export function humanFitGoalsDirections(
  target: IAutoMovieMotionHumanFitGoals.ICentre,
): IAutoMovieVector3[] {
  return (target.axes ?? CENTRE_AXES).map(
    (axis: IAutoMovieMotionHumanFitGoals.IAxis): IAutoMovieVector3 => {
      switch (axis.type) {
        case "axis":
          if (axis.axis === "x") return { x: 1, y: 0, z: 0 };
          if (axis.axis === "y") return { x: 0, y: 1, z: 0 };
          if (axis.axis === "z") return { x: 0, y: 0, z: 1 };
          throw new Error("A centre goal names an unknown world axis");
        case "direction": {
          const length: number = AutoMovieEngineVector3.length(
            axis.direction,
          );
          if (length === 0)
            throw new Error(
              "A centre goal needs nonzero projection directions",
            );
          return AutoMovieEngineVector3.scale(axis.direction, 1 / length);
        }
        default:
          throw new Error("A centre goal needs a tagged projection axis");
      }
    },
  );
}

const CENTRE_AXES: readonly IAutoMovieMotionHumanFitGoals.IAxis[] = [
  { type: "axis", axis: "x" },
  { type: "axis", axis: "y" },
  { type: "axis", axis: "z" },
];
