import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanDigitWalk,
} from "@automovie/interface";

/**
 * A digit's walk from its two joint laws.
 *
 * @param name The chain name.
 * @param centres The centres from the base to the tip.
 * @param dorsal The digit's back direction.
 * @param near The law at the joint nearer the base.
 * @param far The law at the joint nearer the tip.
 * @returns The walk's input.
 */
export function humanDigitInterimWalk(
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

/**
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
