import type { IAutoMovieWorldSurface } from "@automovie/interface";

/** A missing hit or two hits at the same constant height both give zero relief. */
export function hasUniformGround(
  surfaces: readonly IAutoMovieWorldSurface[] | undefined,
): boolean {
  if (surfaces === undefined || surfaces.length === 0) return true;
  const first = surfaces[0]!.height;
  if (first.kind !== "constant") return false;
  for (let i: number = 1; i < surfaces.length; ++i) {
    const { height } = surfaces[i]!;
    if (height.kind !== "constant" || height.value !== first.value) return false;
  }
  return true;
}
