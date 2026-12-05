import type {
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * A posture's variables.
 * Parameter variables: The variables.
 * Returns: The reader of each variable's value, in its own unit, from the
 * posture, written by its joint angles alone.
 */
export function prepareHumanFitVariablesVector(
  variables: readonly IAutoMovieMotionHumanJacobian.IVariable[],
): (posture: IAutoMovieMotionHumanPosture) => Float64Array {
  const reads = variables.map(
    (
      v: IAutoMovieMotionHumanJacobian.IVariable,
    ): ((posture: IAutoMovieMotionHumanPosture) => number) => {
      if (v.kind === "place") {
        const axis = v.axis;
        return (posture) => posture.root[axis];
      }
      if (v.kind === "heading") {
        const axis = v.axis;
        return (posture) => posture[axis];
      }
      const { bone, axis } = v;
      return (posture) => posture.joints[bone]?.[axis] ?? 0;
    },
  );
  return (posture: IAutoMovieMotionHumanPosture): Float64Array =>
    Float64Array.from(reads, (read): number => read(posture));
}
