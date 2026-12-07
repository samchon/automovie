import type {
  IAutoMovieMotionHumanForceSustainedInput,
  IAutoMovieMotionHumanSustainedForce,
  IAutoMovieMotionHumanSustainedForceValue,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The tagged value of a sustained force. A bare rule of film time and a bare
 * vector are the shorthands; a vector declares no tag.
 */
export function prepareValue(
  input: IAutoMovieMotionHumanForceSustainedInput,
): IAutoMovieMotionHumanSustainedForceValue {
  const value: IAutoMovieMotionHumanSustainedForce.IValueInput = input.force;
  if (typeof value === "function")
    return {
      type: "rule",
      read: (t: number): IAutoMovieVector3 => value.call(input, t),
    };
  return "type" in value ? value : { type: "constant", value };
}
