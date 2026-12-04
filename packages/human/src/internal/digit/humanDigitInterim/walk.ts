import type { AutoMovieVector3Tuple, IAutoMovieHumanDigitWalk } from "@automovie/interface";

export function walk(
  name: string,
  centres: AutoMovieVector3Tuple[],
  dorsal: AutoMovieVector3Tuple,
  near: IAutoMovieHumanDigitWalk.ISiteLaw,
  far: IAutoMovieHumanDigitWalk.ISiteLaw,
): IAutoMovieHumanDigitWalk.IInput {
  const mean: IAutoMovieHumanDigitWalk.ISiteLaw =
    near === far
      ? near
      : {
          breadth: (near.breadth + far.breadth) / 2,
          depth: (near.depth + far.depth) / 2,
          // Interpolate absolute dorsal/plantar edges, not their depth ratios.
          // In particular a shared standing plantar edge must remain unchanged.
          dorsal:
            (near.depth * near.dorsal + far.depth * far.dorsal) /
            (near.depth + far.depth),
          shoulder: (near.shoulder + far.shoulder) / 2,
          ...(near.jets !== undefined && near.jets === far.jets
            ? { jets: near.jets }
            : {}),
        };
  return {
    name,
    centres,
    dorsal,
    tip: far.depth / 2,
    law: (site: string): IAutoMovieHumanDigitWalk.ISiteLaw => {
      const kind: "near" | "mean" | "far" = SITES[site] ?? "far";
      return kind === "near" ? near : kind === "mean" ? mean : far;
    },
    order: 64,
    gap: 1,
  };
}

/*
 * The sites of a three-bone digit walk, by the joint law each takes.
 */
const SITES: Readonly<Record<string, "near" | "mean" | "far">> = {
  base: "near",
  "shaft 0": "near",
  "joint 1": "near",
  "shaft 1": "mean",
  "joint 2": "far",
  "shaft 2": "far",
  end: "far",
};
