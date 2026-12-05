import type { IAutoMovieMotionHumanFitGoals } from "@automovie/interface";

/**
 * Validated angle limits in radians; a scalar has coincident limits.
 * Parameter target: The geometric angle goal.
 * Returns: Its ordered inclusive limits in radians.
 */
export function humanFitGoalsBounds(
  target: IAutoMovieMotionHumanFitGoals.IAngle,
): readonly [number, number] {
  const targetDegrees: IAutoMovieMotionHumanFitGoals.IDegrees =
    target.degrees;
  let degrees: readonly [number, number];
  switch (targetDegrees.type) {
    case "exact":
      degrees = [targetDegrees.value, targetDegrees.value];
      break;
    case "range":
      degrees = [targetDegrees.minimum, targetDegrees.maximum];
      break;
    default:
      throw new Error("An included-angle goal needs exact or ranged degrees");
  }
  if (degrees[0] <= 0 || degrees[0] > degrees[1] || degrees[1] >= 180)
    throw new Error(
      "An included-angle goal needs ordered degrees strictly between 0 and 180",
    );
  return [(degrees[0] * Math.PI) / 180, (degrees[1] * Math.PI) / 180];
}
