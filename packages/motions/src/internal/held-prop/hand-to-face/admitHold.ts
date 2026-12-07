import type {
  IAutoMovieMotionHumanHandToFace,
  IAutoMovieMotionHumanHandToFaceHold,
} from "@automovie/interface";

/**
 * Tag the legacy shorthands. A bare number is a fixed hold and an untagged
 * range draws one.
 */
export function admitHold(
  input: IAutoMovieMotionHumanHandToFace.HoldInput,
): IAutoMovieMotionHumanHandToFaceHold {
  if (typeof input === "number") return { type: "seconds", duration: input };
  if (input.type === undefined)
    return { type: "range", between: input.between };
  return input;
}
