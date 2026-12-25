import type { IAutoMovieHumanPigmentation } from "@automovie/interface";

import { HUMAN_LIP_MEASURES } from "./HUMAN_LIP_MEASURES";
import { HUMAN_PIGMENT_RANGES } from "./HUMAN_PIGMENT_RANGES";
import { HUMAN_SKIN_SURFACE } from "./HUMAN_SKIN_SURFACE";
import type { IHumanPigmentFit } from "./IHumanPigmentFit";
import { fitHumanPigment } from "./fitHumanPigment";

/**
 * Melanin and blood of a person's bare lips from those of the skin.
 *
 * The measured colours of `HUMAN_LIP_MEASURES` are turned into pigments, of the lip and of
 * the skin of the same group. The melanin of the skin then places the person between the
 * groups, and under the lightest or over the darkest one both pigments keep that group's
 * ratio. So skin without melanin has lips without it. ESTIMATE: that the blood of the lips
 * goes with that of the skin.
 *
 * An instrument on the skin takes the reflection of its surface with it.
 *
 * @param eumelaninShare Share of eumelanin in the melanin. The groups are solved for it here,
 *   once.
 * @returns A reader of the lips' pigments, and of what is left between each measured lip and
 *   the colour of its pigments, CIELAB units in the order of the measures.
 */
export function pigmentHumanLips(eumelaninShare: number): (
  person: Pick<IAutoMovieHumanPigmentation, "haemoglobin" | "melanin">,
) => Pick<IAutoMovieHumanPigmentation, "haemoglobin" | "melanin"> & { readonly residuals: readonly number[] } {
  const { groups, residuals }: ISolved = solve(eumelaninShare);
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
        haemoglobin * read("lip", "haemoglobin") / read("skin", "haemoglobin"),
      ),
      residuals,
    };
  };
}

/** Pigments of one group's lip and skin. */
interface IGroup {
  readonly lip: IHumanPigmentFit;
  readonly skin: IHumanPigmentFit;
}

/** The measured groups as pigments of one eumelanin share. */
interface ISolved {
  /** By rising melanin of the skin. */
  readonly groups: readonly IGroup[];
  readonly residuals: readonly number[];
}

function solve(share: number): ISolved {
  const groups: readonly IGroup[] = HUMAN_LIP_MEASURES.map((
    { lip: [lightness, chroma, hue], skin }: (typeof HUMAN_LIP_MEASURES)[number],
  ): IGroup => {
    const turn: number = (hue * Math.PI) / 180;
    return {
      lip: fitHumanPigment([lightness, chroma * Math.cos(turn), chroma * Math.sin(turn)], share, 0),
      skin: fitHumanPigment(skin, share, HUMAN_SKIN_SURFACE.reflection),
    };
  });
  return {
    groups: [...groups].sort(
      (a: IGroup, b: IGroup): number => a.skin.melanin - b.skin.melanin,
    ),
    residuals: groups.map(({ lip }: IGroup): number => lip.residual),
  };
}
