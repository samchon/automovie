import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHumanPigmentation } from "@automovie/interface";

import { HUMAN_LIP_MEASURES } from "./HUMAN_LIP_MEASURES";
import { HUMAN_PIGMENT_RANGES } from "./HUMAN_PIGMENT_RANGES";
import { HUMAN_SKIN_SURFACE } from "./HUMAN_SKIN_SURFACE";
import { HUMAN_SKIN_TISSUE } from "./HUMAN_SKIN_TISSUE";
import type { IHumanPigmentFit } from "./IHumanPigmentFit";
import { fitHumanPigment } from "./fitHumanPigment";

/**
 * Melanin, blood and relative epidermal thickness of a person's bare lips from those of the skin.
 *
 * The measured colours of `HUMAN_LIP_MEASURES` are turned into pigments of the lip and of
 * the skin of the same population at the physiological reference eumelanin share and the
 * thinner vermilion epidermis (`LIP_EPIDERMIS`). The melanin of the skin then places the
 * person between the groups, and under the lightest or over the darkest one both pigments
 * keep that group's ratio. So skin without melanin has lips without it, and its eumelanin
 * share remains irrelevant when melanin is zero. ESTIMATE: that the blood of the lips goes
 * with that of the skin, and that the vermilion epidermis is three quarters as thick.
 *
 * An instrument on the skin takes the reflection of its surface with it.
 *
 * @param _eumelaninShare Eumelanin share of the wearer; kept on the reader signature for
 *   regional pigment tables, while the population ratios come from the measured populations.
 * @returns A reader of the lips' pigments, relative epidermal thickness, and of what is left
 *   between each measured lip and the colour of its pigments, CIELAB units in the order of
 *   the measures.
 */
export function pigmentHumanLips(_eumelaninShare: number): (
  person: Pick<IAutoMovieHumanPigmentation, "haemoglobin" | "melanin">,
) => Pick<IAutoMovieHumanPigmentation, "haemoglobin" | "melanin"> & {
  readonly epidermis: number;
  readonly residuals: readonly number[];
} {
  const { groups, residuals }: ISolved = SOLVED;
  return (
    { melanin, haemoglobin }: Pick<IAutoMovieHumanPigmentation, "haemoglobin" | "melanin">,
  ): ReturnType<ReturnType<typeof pigmentHumanLips>> => {
    let next: number = 0;
    while (next < groups.length && groups[next]!.skin.melanin < melanin) ++next;
    const above: IGroup = groups[Math.min(next, groups.length - 1)]!;
    const below: IGroup = groups[Math.max(0, next - 1)]!;
    const span: number = above.skin.melanin - below.skin.melanin;
    const t: number = span === 0 ? 0 : (melanin - below.skin.melanin) / span;
    const read = (of: "lip" | "skin", kind: "haemoglobin" | "melanin"): number =>
      below[of][kind] + t * (above[of][kind] - below[of][kind]);
    return {
      melanin: Math.min(
        HUMAN_PIGMENT_RANGES.melanin[1],
        melanin * read("lip", "melanin") / Math.max(1e-9, read("skin", "melanin")),
      ),
      haemoglobin: Math.min(
        HUMAN_PIGMENT_RANGES.haemoglobin[1],
        read("lip", "haemoglobin") *
          AutoMovieGeometryMath.pow(
            Math.max(1e-9, haemoglobin) / read("skin", "haemoglobin"),
            LIP_BLOOD_EXPONENT,
          ),
      ),
      epidermis: LIP_EPIDERMIS,
      residuals,
    };
  };
}

/** Pigments of one group's lip and skin. */
interface IGroup {
  readonly lip: IHumanPigmentFit;
  readonly skin: IHumanPigmentFit;
}

/** The measured groups as pigments of the reference population. */
interface ISolved {
  /** By rising melanin of the skin. */
  readonly groups: readonly IGroup[];
  readonly residuals: readonly number[];
}

/** Physiological eumelanin share of the measured reference populations (Donner and Jensen 2006). */
const REFERENCE_EUMELANIN: number = 0.7;

/** ESTIMATE: vermilion epidermis thickness over ordinary facial skin. */
const LIP_EPIDERMIS: number = 0.75;

/**
 * ESTIMATE: sub-linear scaling of vermilion papillary capillary blood with forearm dermal
 * haemoglobin so lips retain healthy vascular warmth at lower dermal blood fractions.
 */
const LIP_BLOOD_EXPONENT: number = 0.65;

const SOLVED: ISolved = solve();

function solve(): ISolved {
  const lipEpidermisMm: number = HUMAN_SKIN_TISSUE.epidermisMm * LIP_EPIDERMIS;
  const groups: readonly IGroup[] = HUMAN_LIP_MEASURES.map((
    { lip: [lightness, chroma, hue], skin }: (typeof HUMAN_LIP_MEASURES)[number],
  ): IGroup => {
    const turn: number = (hue * Math.PI) / 180;
    return {
      lip: fitHumanPigment(
        [lightness, chroma * AutoMovieGeometryMath.cos(turn), chroma * AutoMovieGeometryMath.sin(turn)],
        REFERENCE_EUMELANIN,
        0,
        lipEpidermisMm,
      ),
      skin: fitHumanPigment(skin, REFERENCE_EUMELANIN, HUMAN_SKIN_SURFACE.reflection),
    };
  });
  return {
    groups: [...groups].sort(
      (a: IGroup, b: IGroup): number => a.skin.melanin - b.skin.melanin,
    ),
    residuals: groups.map(({ lip }: IGroup): number => lip.residual),
  };
}
