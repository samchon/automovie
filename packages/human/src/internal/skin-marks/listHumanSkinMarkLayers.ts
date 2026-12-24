import type {
  IAutoMovieHumanOwnSkinMark,
  IAutoMovieHumanPlacedSkinMark,
  IAutoMovieHumanSkinAppearance,
  IAutoMovieHumanSkinMark,
  IAutoMovieHumanSkinMarks,
  IAutoMovieHumanSkinSites,
} from "@automovie/interface";

import { HUMAN_SKIN_MARK_KINDS } from "./HUMAN_SKIN_MARK_KINDS";
import type { HumanSkinMarkName } from "./HumanSkinMarkName";
import type { IHumanPlacedSkinMark } from "./IHumanPlacedSkinMark";
import type { IHumanSkinMarkKind } from "./IHumanSkinMarkKind";
import type { IHumanSkinMarkLayer } from "./IHumanSkinMarkLayer";

/**
 * Lower the authored marks of one skin to the fields that the general law draws.
 *
 * Every kind joins its row of `HUMAN_SKIN_MARK_KINDS`, or the row that an own kind
 * states, with what the author asks of it. The marks put at a place are a field of
 * their own beside the scattered ones. A kind that asks for nothing gives no field, so a
 * zero amount or contrast costs nothing and leaves nothing. A kind with an onset
 * spreads with the amount.
 *
 * @param appearance The authored seed and marks.
 * @param weigh Weights of the named places under the given shares.
 * @param place Skin under the marks of one kind that are put at a place, given their usual
 *   diameter and their path in the author's record.
 * @param closed One per triangle that no mark reaches.
 * @throws RangeError For a value outside its contract.
 */
export function listHumanSkinMarkLayers(
  appearance: Pick<IAutoMovieHumanSkinAppearance, "seed" | "marks">,
  weigh: (shares: IAutoMovieHumanSkinSites) => ArrayLike<number>,
  place: (
    marks: readonly IAutoMovieHumanPlacedSkinMark[], diameterMm: number, path: string,
  ) => readonly IHumanPlacedSkinMark[],
  closed?: Uint8Array,
): IHumanSkinMarkLayer[] {
  const seed: number = admitSeed(appearance.seed ?? 0);
  const layers: IHumanSkinMarkLayer[] = [];
  const marks: IAutoMovieHumanSkinMarks = appearance.marks ?? {};
  for (const name of Object.keys(HUMAN_SKIN_MARK_KINDS) as HumanSkinMarkName[])
    if (marks[name] !== undefined)
      lower(name, HUMAN_SKIN_MARK_KINDS[name], marks[name]);
  marks.own?.forEach((mark: IAutoMovieHumanOwnSkinMark, i: number): void =>
    lower(`own[${i}]`, kindOf(mark, i), mark));
  return layers;

  function lower(
    name: string,
    kind: IHumanSkinMarkKind,
    mark: IAutoMovieHumanSkinMark,
  ): void {
    const diameterMm: number = mark.sizeMm ?? kind.diameterMm;
    const contrast: number = mark.contrast ?? 1;
    const shares: IAutoMovieHumanSkinSites = mark.sites ?? kind.sites;
    admitShare(mark.amount, name, "amount");
    admitShare(contrast, name, "contrast");
    if (diameterMm < 0.5 || diameterMm > 200)
      throw new RangeError(`prepareHumanSkinMarks: ${name} size outside [0.5, 200] mm`);
    for (
      const [site, share] of
      Object.entries(shares) as [string, number | undefined][]
    )
      if (share !== undefined) admitShare(share, name, site);
    const own: number = admitSeed(mark.seed ?? seed);
    if (contrast === 0) return;
    const common: Pick<
      IHumanSkinMarkLayer,
      "closed" | "contrast" | "ink" | "irregularity" | "relief" | "seed" | "softness"
    > = {
      seed: own,
      contrast,
      softness: kind.softness,
      irregularity: kind.irregularity,
      relief: kind.relief,
      ink: kind.pigment,
      ...(closed === undefined ? {} : { closed }),
    };
    const { population }: IHumanSkinMarkKind = kind;
    if (
      mark.amount > 0 &&
      (population.type !== "density" ||
      population.perSquareCm > 0)
    ) {
      const onset: number = kind.onset ?? 1;
      layers.push({
        ...common,
        name,
        stream: kind.stream,
        population,
        amount: mark.amount,
        fade: FADE,
        diameterMm: diameterMm * (onset + (1 - onset) * mark.amount),
        spread: kind.spread,
        variation: kind.variation,
        weights: weigh(shares),
        ...(kind.onset === undefined ? {} : { spreads: true }),
      });
    }
    if (mark.placed === undefined || mark.placed.length === 0) return;
    layers.push({
      ...common,
      name: `${name}.placed`,
      stream: kind.stream + PLACED,
      population: {
        type: "placed",
        marks: place(mark.placed, diameterMm, `skin.marks.${name}.placed`),
      },
      amount: 1,
      fade: 0,
      diameterMm,
      spread: 1,
      variation: 0,
      weights: weigh({}),
    });
  }
}

/**
 * Row of a kind that states itself. ESTIMATE: what its marks take when it states nothing,
 * the middle of the named kinds.
 */
function kindOf(
  {
    perSquareCm = 1, melanin = 0, blood = 0, edge = 0.25, uneven = 0.15, heightMm = 0,
  }: IAutoMovieHumanOwnSkinMark,
  at: number,
): IHumanSkinMarkKind {
  return {
    stream: OWN + at,
    population: { type: "density", perSquareCm },
    diameterMm: 5,
    spread: 1,
    variation: 0,
    softness: edge,
    irregularity: uneven,
    relief: heightMm / 1000,
    pigment: {
      melanin: { scale: 1, add: melanin },
      haemoglobin: { scale: 1, add: blood },
    },
    // A mole may lie on any skin.
    sites: HUMAN_SKIN_MARK_KINDS.mole.sites,
  };
}

/** Own: growth of the amount over which one mark comes in. */
const FADE: number = 0.1;

/** First stream of the kinds that state themselves, past those of the named kinds. */
const OWN: number = 256;

/** Step from the stream of a kind to that of its marks put at a place, past every list of own kinds. */
const PLACED: number = 65536;

/** A seed within its contract. */
function admitSeed(seed: number): number {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
    throw new RangeError(
      "prepareHumanSkinMarks: seed outside the unsigned 32-bit range",
    );
  return seed;
}

/** Refuse a share outside `[0, 1]`. */
function admitShare(value: number, kind: string, field: string): void {
  const valid: boolean = value >= 0 && value <= 1;
  if (!valid)
    throw new RangeError(`prepareHumanSkinMarks: ${kind} ${field} outside [0, 1]`);
}
