import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";

/** Name the loop of a drawn part whose ends boundaries stand on. */
export function partRingKey({
  occurrence,
  boundary: { loop },
}: Pick<IAutoMovieGeometryPartCompiled.IBoundary, "occurrence" | "boundary">): string {
  return JSON.stringify([occurrence, loop]);
}
