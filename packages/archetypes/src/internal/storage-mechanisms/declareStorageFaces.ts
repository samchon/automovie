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
  return [
    {
      id: "push",
      kind: "surface",
      at: {
        part: null,
        offset: { x: width / 2, y: height / 2 },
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
