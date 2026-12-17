import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanScalpHair,
} from "@automovie/interface";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import type { IHumanScalpBinding } from "../hair-surface/IHumanScalpBinding";
import { prepareHumanHairCranium } from "../hair-surface/prepareHumanHairCranium";
import { prepareHumanScalpSurface } from "../hair-surface/prepareHumanScalpSurface";
import type { IHumanScalpHair } from "./IHumanScalpHair";
import type { IHumanScalpLayout } from "./IHumanScalpLayout";
import { isHumanHairlineShaped } from "./isHumanHairlineShaped";
import { listHumanScalpHairRefusals } from "./listHumanScalpHairRefusals";
import { prepareHumanScalpHair } from "./prepareHumanScalpHair";
import { shapeHumanHairline } from "./shapeHumanHairline";

const DEGREE: number = Math.PI / 180;

/**
 * Cut one authored hair on a generated head, for every consumer of it.
 *
 * The crop keeps the R4 pilot's swept allocation. ESTIMATE for the short
 * cut: combed hair lies flatter and more aligned, so it emerges at 4 to 20
 * degrees with a 15 degree half spread around the styled direction. A draped
 * cut takes only the roots, width and hairline of these layouts and combs over
 * the head's own skin.
 *
 * The indexes of the head live only during the call. The guides outlive them.
 *
 * @param skin Immutable prepared rest body in figure metres.
 * @param hair Authored hair.
 * @returns The cut, or null for a shaved scalp.
 * @throws {RangeError} For every unsupported field together, before any surface
 *   query, or for a cut that does not fit the head.
 */
export function prepareHumanHeadHair(
  skin: Pick<IAutoMovieHumanPreparedSkin, "bodyMesh" | "coordinates" | "owners" | "restBones">,
  hair: IAutoMovieHumanScalpHair,
): IHumanScalpHair | null {
  // Refuse before the cranial index, the costly step of a new cut.
  const refusals: string[] = listHumanScalpHairRefusals(hair);
  if (refusals.length !== 0) throw new RangeError(refusals.join(" "));
  if (hair.length === 0) return null;
  if (!isHumanHairlineShaped(hair.hairline))
    throw new Error("Expected an admitted hairline.");
  // The round planar cuts read no cranium, so index it on first use.
  let solid: IHumanHairCranium | undefined;
  function cranium(): IHumanHairCranium {
    solid ??= prepareHumanHairCranium(skin);
    return solid;
  }
  const line: typeof boundary = hair.hairline === "round"
    ? boundary
    : shapeHumanHairline(hair.hairline, boundary, cranium().height);
  let surface: IHumanScalpBinding | undefined = prepareHumanScalpSurface(
    skin,
    line,
  );
  const short: boolean = hair.style === "short";
  const layout: IHumanScalpLayout = {
    rings: 24,
    sectors: 128,
    width: 0.018,
    rise: (short ? 20 : 25) * DEGREE,
    sweep: {
      boundary: line,
      minimumRise: 4 * DEGREE,
      turn: (short ? 0 : 30) * DEGREE,
      spread: (short ? 15 : 50) * DEGREE,
    },
  };
  const result: IHumanScalpHair | null = prepareHumanScalpHair(
    {
      generation: surface.generation,
      sample: (
        a: number,
        t: number,
      ): ReturnType<IHumanScalpBinding["sample"]> =>
        surface!.sample(a, t),
    },
    hair,
    layout,
    cranium,
  );
  surface = undefined;
  solid = undefined;
  return result;
}

/**
 * Authored round hairline in degrees from the superior ray at forehead,
 * temples and nape. The generated cranial wall sets every radius.
 */
function boundary(azimuth: number): number {
  return (70 - 32 * Math.cos(azimuth)) * DEGREE;
}
