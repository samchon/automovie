import { AutoMovieCoreModelCompiler } from "@automovie/core";

/** Declare a proportion of a display dimension with an optional upper limit. */
export function deriveStagePropShare(
  size: number,
  factor: number,
  most?: number,
): number {
  return AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor, powers: { size: 1 } }], most },
    { size },
  );
}
