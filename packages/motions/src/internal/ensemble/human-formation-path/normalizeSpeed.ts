import type { IAutoMovieMotionHumanFormation, IAutoMovieMotionHumanFormationSpeed } from "@automovie/interface";

export function normalizeSpeed(
  input: IAutoMovieMotionHumanFormation.SpeedInput,
): IAutoMovieMotionHumanFormationSpeed {
  // A bare number is the cruise shorthand and untagged marks predate the tag.
  if (typeof input === "number") return { type: "cruise", speed: input };
  return input.type === undefined
    ? { type: "marks", marks: input.marks }
    : input;
}
