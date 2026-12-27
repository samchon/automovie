import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHumanPigmentation } from "@automovie/interface";

import { HUMAN_LIP_EPIDERMIS } from "./HUMAN_LIP_EPIDERMIS";
import { HUMAN_LIP_GROUPS } from "./HUMAN_LIP_GROUPS";
import { HUMAN_PIGMENT_RANGES } from "./HUMAN_PIGMENT_RANGES";
import type { IHumanLipGroup } from "./IHumanLipGroup";

/**
 * Melanin, blood and relative epidermal thickness of a person's bare lips from those of the skin.
 *
 * `HUMAN_LIP_GROUPS` gives the measured colours of `HUMAN_LIP_MEASURES` as pigments of the lip and of
 * the skin of the same population at the physiological reference eumelanin share and the
 * thinner vermilion epidermis (`HUMAN_LIP_EPIDERMIS`). The melanin of the skin then places the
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
  return (
    { melanin, haemoglobin }: Pick<IAutoMovieHumanPigmentation, "haemoglobin" | "melanin">,
  ): ReturnType<ReturnType<typeof pigmentHumanLips>> => {
    let next: number = 0;
    while (next < GROUPS.length && GROUPS[next]!.skin.melanin < melanin) ++next;
    const above: IHumanLipGroup = GROUPS[Math.min(next, GROUPS.length - 1)]!;
    const below: IHumanLipGroup = GROUPS[Math.max(0, next - 1)]!;
    const span: number = above.skin.melanin - below.skin.melanin;
    const t: number = span === 0 ? 0 : (melanin - below.skin.melanin) / span;
    const read = (
      of: "lip" | "skin",
      kind: "haemoglobin" | "melanin",
    ): number =>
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
      epidermis: HUMAN_LIP_EPIDERMIS,
      residuals: RESIDUALS,
    };
  };
}

/** The groups by rising melanin of the skin. */
const GROUPS: readonly IHumanLipGroup[] = [...HUMAN_LIP_GROUPS].sort(
  (a: IHumanLipGroup, b: IHumanLipGroup): number => a.skin.melanin - b.skin.melanin,
);

const RESIDUALS: readonly number[] = HUMAN_LIP_GROUPS.map(
  ({ lip }: IHumanLipGroup): number => lip.residual,
);

/**
 * ESTIMATE: sub-linear scaling of vermilion papillary capillary blood with forearm dermal
 * haemoglobin so lips retain healthy vascular warmth at lower dermal blood fractions.
 */
const LIP_BLOOD_EXPONENT: number = 0.65;
