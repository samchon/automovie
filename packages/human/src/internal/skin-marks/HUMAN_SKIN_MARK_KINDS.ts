import type { HumanSkinMarkName } from "./HumanSkinMarkName";

type IMarkPopulation =
  | { readonly type: "density"; readonly perSquareCm: number }
  | { readonly type: "ranked"; readonly count: number };

interface IMarkKind {
  readonly population: IMarkPopulation;
}

/**
 * Full population reference for each named skin mark kind.
 *
 * Used by v1-to-v2 parameter migration to convert legacy mark densities and
 * counts into normalized amounts in `[0, 1]`.
 */
export const HUMAN_SKIN_MARK_KINDS: Readonly<Record<HumanSkinMarkName, IMarkKind>> = {
  freckle: { population: { type: "density", perSquareCm: 14 } },
  lentigo: { population: { type: "density", perSquareCm: 0.35 } },
  mole: { population: { type: "ranked", count: 400 } },
  blemish: { population: { type: "density", perSquareCm: 0.7 } },
  scar: { population: { type: "density", perSquareCm: 3 } },
  angioma: { population: { type: "density", perSquareCm: 0.05 } },
  cafeAuLait: { population: { type: "ranked", count: 24 } },
  portWine: { population: { type: "ranked", count: 4 } },
  vitiligo: { population: { type: "ranked", count: 160 } },
  melasma: { population: { type: "density", perSquareCm: 0.4 } },
  mottling: { population: { type: "density", perSquareCm: 0.15 } },
};
