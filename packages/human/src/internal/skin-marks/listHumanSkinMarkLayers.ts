import type {
  IAutoMovieHumanAcne,
  IAutoMovieHumanFreckles,
  IAutoMovieHumanMoles,
  IAutoMovieHumanSkinAppearance,
  IAutoMovieHumanSkinMark,
  IAutoMovieHumanSkinMarks,
  IAutoMovieHumanSkinSites,
} from "@automovie/interface";

import { HUMAN_SKIN_MARK_COLOR } from "../skin-appearance/HUMAN_SKIN_MARK_COLOR";
import type { IHumanSkinSites } from "../skin-appearance/IHumanSkinSites";
import { HUMAN_SKIN_MARK_KINDS } from "./HUMAN_SKIN_MARK_KINDS";
import type { IHumanSkinMarkField } from "./IHumanSkinMarkField";
import type { IHumanSkinMarkKind } from "./IHumanSkinMarkKind";
import type { IHumanSkinMarkLayer } from "./IHumanSkinMarkLayer";

/**
 * Lower the authored marks of one skin to the fields that the general law draws.
 *
 * The three older groups become sharp round fields without a fade, in units of
 * their own. Freckles and moles change the pigments as their kinds in `marks` do.
 * Every kind of `marks` joins its row of `HUMAN_SKIN_MARK_KINDS` with
 * what the author asks of it. A group that asks for nothing gives no field, so a
 * zero amount or contrast costs nothing and leaves nothing. A kind with an onset
 * spreads with the amount.
 *
 * @param appearance The authored seed and groups.
 * @param sites Weights of the older groups.
 * @param weigh Weights of the named places under the given shares.
 * @param closed One per triangle that no mark of `marks` reaches.
 * @throws RangeError For a value outside its contract.
 */
export function listHumanSkinMarkLayers(
  appearance: Pick<IAutoMovieHumanSkinAppearance, "seed" | "freckles" | "moles" | "acne" | "marks">,
  sites: Pick<IHumanSkinSites, "freckle" | "mole" | "acne">,
  weigh: (shares: IAutoMovieHumanSkinSites) => ArrayLike<number>,
  closed?: Uint8Array,
): IHumanSkinMarkLayer[] {
  const seed: number = admitSeed(appearance.seed ?? 0);
  const { freckles, moles, acne }: typeof appearance = appearance;
  const layers: IHumanSkinMarkLayer[] = [];
  if (freckles !== undefined && asksFreckles(freckles))
    layers.push({
      ...PLAIN, name: "freckle", stream: 1, seed, weights: sites.freckle,
      population: { type: "density", perSquareCm: freckles.density },
      diameterMm: freckles.diameterMm, contrast: freckles.contrast, ink: HUMAN_SKIN_MARK_KINDS.freckle.pigment,
    });
  if (moles !== undefined && asksMoles(moles))
    layers.push({
      ...PLAIN, name: "mole", stream: 2, seed, weights: sites.mole,
      population: { type: "drawn", count: moles.count },
      diameterMm: moles.diameterMm, contrast: moles.contrast, ink: HUMAN_SKIN_MARK_KINDS.mole.pigment,
    });
  if (acne !== undefined && asksAcne(acne))
    layers.push({
      ...PLAIN, name: "acne", stream: 3, seed, weights: sites.acne,
      population: { type: "density", perSquareCm: acne.density },
      diameterMm: acne.diameterMm, contrast: acne.severity, ink: HUMAN_SKIN_MARK_COLOR.inflamed,
    });
  const marks: IAutoMovieHumanSkinMarks = appearance.marks ?? {};
  for (
    const name of
    Object.keys(HUMAN_SKIN_MARK_KINDS) as (keyof IAutoMovieHumanSkinMarks)[]
  ) {
    const mark: IAutoMovieHumanSkinMark | undefined = marks[name];
    if (mark === undefined) continue;
    const kind: IHumanSkinMarkKind = HUMAN_SKIN_MARK_KINDS[name];
    const diameterMm: number = mark.sizeMm ?? kind.diameterMm;
    const contrast: number = mark.contrast ?? 1;
    const shares: IAutoMovieHumanSkinSites = mark.sites ?? kind.sites;
    admitShare(mark.amount, name, "amount");
    admitShare(contrast, name, "contrast");
    if (diameterMm < 0.5 || diameterMm > 200)
      throw new RangeError(`prepareHumanSkinMarks: ${name} size outside [0.5, 200] mm`);
    for (
      const [place, share] of
      Object.entries(shares) as [string, number | undefined][]
    )
      if (share !== undefined) admitShare(share, name, place);
    const own: number = admitSeed(mark.seed ?? seed);
    if (mark.amount === 0 || contrast === 0) continue;
    const onset: number = kind.onset ?? 1;
    layers.push({
      name,
      seed: own,
      stream: kind.stream,
      population: kind.population,
      amount: mark.amount,
      fade: FADE,
      diameterMm: diameterMm * (onset + (1 - onset) * mark.amount),
      spread: kind.spread,
      contrast,
      variation: kind.variation,
      softness: kind.softness,
      irregularity: kind.irregularity,
      relief: kind.relief,
      ink: kind.pigment,
      weights: weigh(shares),
      ...(kind.onset === undefined ? {} : { spreads: true }),
      ...(closed === undefined ? {} : { closed }),
    });
  }
  return layers;
}

/** Own: growth of the amount over which one mark comes in. */
const FADE: number = 0.1;

/**
 * What the older groups have in common. Diameters spread to a third of the
 * largest. Unverified: the freckle and mole contracts fix only that range, the
 * acne contract only its largest, and no size distribution was found.
 */
const PLAIN: Pick<
  IHumanSkinMarkField,
  "amount" | "fade" | "irregularity" | "relief" | "softness" | "spread" | "variation"
> = {
  amount: 1,
  fade: 0,
  irregularity: 0,
  relief: 0,
  softness: 0,
  spread: 3,
  variation: 0,
};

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

/** Whether the freckle group requests marks, after checking its ranges. */
function asksFreckles(field: IAutoMovieHumanFreckles): boolean {
  if (field.density < 0 || field.density > 40)
    throw new RangeError("prepareHumanSkinMarks: freckle density outside [0, 40]");
  if (field.diameterMm < 2 || field.diameterMm > 6)
    throw new RangeError("prepareHumanSkinMarks: freckle diameter outside [2, 6] mm");
  if (field.contrast < 0 || field.contrast > 1)
    throw new RangeError("prepareHumanSkinMarks: freckle contrast outside [0, 1]");
  return field.density !== 0 && field.contrast !== 0;
}

/** Whether the mole group requests marks, after checking its ranges. */
function asksMoles(field: IAutoMovieHumanMoles): boolean {
  if (field.count < 0 || field.count > 200)
    throw new RangeError("prepareHumanSkinMarks: mole count outside [0, 200]");
  if (field.diameterMm < 1 || field.diameterMm > 6)
    throw new RangeError("prepareHumanSkinMarks: mole diameter outside [1, 6] mm");
  const validContrast: boolean = field.contrast >= 0 && field.contrast <= 1;
  if (!validContrast)
    throw new RangeError("prepareHumanSkinMarks: mole contrast outside [0, 1]");
  return field.count !== 0 && field.contrast !== 0;
}

/** Whether the acne group requests marks, after checking its ranges. */
function asksAcne(field: IAutoMovieHumanAcne): boolean {
  if (field.density < 0 || field.density > 10)
    throw new RangeError("prepareHumanSkinMarks: acne density outside [0, 10]");
  if (field.diameterMm < 3 || field.diameterMm > 10)
    throw new RangeError("prepareHumanSkinMarks: acne diameter outside [3, 10] mm");
  if (field.severity < 0 || field.severity > 1)
    throw new RangeError("prepareHumanSkinMarks: acne severity outside [0, 1]");
  return field.density !== 0 && field.severity !== 0;
}
