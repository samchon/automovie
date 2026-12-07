import type {
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanFormationSpeed,
} from "@automovie/interface";

/** Expand a formation speed shorthand to its tagged form. */
export function normalizeSpeed(
  input: IAutoMovieMotionHumanFormation.SpeedInput,
): IAutoMovieMotionHumanFormationSpeed {
  // A bare number is the cruise shorthand and untagged marks predate the tag.
  if (typeof input === "number") return { type: "cruise", speed: input };
  return input.type === undefined
    ? { type: "marks", marks: input.marks }
    : input;
}
