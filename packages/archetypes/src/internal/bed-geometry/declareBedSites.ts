import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelSite } from "@automovie/interface";

/**
 * The top of a mattress as the surface a sleeper lies on, and its two long
 * edges as seats facing out.
 */
export function declareBedSites(
  mattress: string,
  width: number,
  length: number,
): readonly IAutoMovieModelSite<"surface" | "leftSide" | "rightSide">[] {
  const half: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { width: 1 } }] },
    { width },
  );
  return [
    {
      id: "surface",
      kind: "surface",
      at: { part: mattress, align: { y: "max" } },
      width,
      depth: length,
    },
    {
      id: "leftSide",
      kind: "seat",
      at: {
        part: mattress,
        align: { x: "max", y: "max" },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
      },
      width: length,
      depth: half,
    },
    {
      id: "rightSide",
      kind: "seat",
      at: {
        part: mattress,
        align: { x: "min", y: "max" },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
      width: length,
      depth: half,
    },
  ];
}
