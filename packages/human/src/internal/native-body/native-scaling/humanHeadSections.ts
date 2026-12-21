import type { IAutoMovieHumanNativeFields } from "@automovie/interface";

/** Admit ordered transverse supports before they enter the cranial profile. */
export function humanHeadSections(
  input: unknown,
): asserts input is readonly IAutoMovieHumanNativeFields.IHeadSection[] {
  if (!Array.isArray(input) || !input.length)
    throw new Error("Expected at least one head section.");
  let previous: number = -Infinity;
  for (const section of input) {
    if (!section || !Number.isFinite(section.height) || section.height <= previous ||
        !Number.isFinite(section.breadth) || section.breadth <= 0 ||
        !Number.isFinite(section.depth) || section.depth <= 0 ||
        Object.keys(section).some((key) => key !== "height" && key !== "breadth" && key !== "depth"))
      throw new Error("Head sections need ascending heights and positive breadth and depth in millimetres.");
    previous = section.height;
  }
}
