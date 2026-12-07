import type {
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanFormationHeading,
} from "@automovie/interface";

/** Expand a formation heading shorthand to its tagged form. */
export function normalizeHeading(
  input: IAutoMovieMotionHumanFormation.HeadingInput | undefined,
): IAutoMovieMotionHumanFormationHeading {
  // "along" and a bare number are the shorthands of the tagged headings.
  if (input === undefined || input === "along") return { type: "along" };
  if (typeof input === "number") return { type: "fixed", heading: input };
  return input;
}
