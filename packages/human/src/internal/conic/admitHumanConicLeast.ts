import type { IAutoMovieHumanConicSection } from "@automovie/interface";

/**
 * Tag a layout's least shoulder once, so section building reads only the
 * tag. Stored layouts, F1's toe layout among them, still write the untagged
 * forms: a bare number is one shoulder for every arc and a list is one per
 * arc.
 */
export function admitHumanConicLeast(
  input: IAutoMovieHumanConicSection.ILayout["least"],
): IAutoMovieHumanConicSection.ILeast | undefined {
  if (input === undefined) return undefined;
  if (typeof input === "number") return { type: "uniform", shoulder: input };
  if ("type" in input) return input;
  return { type: "perArc", shoulders: input };
}
