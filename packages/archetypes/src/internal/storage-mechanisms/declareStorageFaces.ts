import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelSite } from "@automovie/interface";

/**
 * The `push` face on the `+X` side, where a cabinet is pushed when it is moved,
 * and its `top`.
 */
export function declareStorageFaces(
  width: number,
  height: number,
  depth: number,
): readonly IAutoMovieModelSite<"push" | "top">[] {
  const side: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { width: 1 } }] },
    { width },
  );
  const middle: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { height: 1 } }] },
    { height },
  );
  return [
    {
      id: "push",
      kind: "surface",
      at: {
        part: null,
        offset: { x: side, y: middle },
        facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
      width: depth,
      depth: height,
    },
    {
      id: "top",
      kind: "surface",
      at: { part: null, offset: { y: height } },
      width,
      depth,
    },
  ];
}
