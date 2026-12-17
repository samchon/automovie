import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanScalpHair,
} from "@automovie/interface";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import type { IHumanScalpBinding } from "../hair-surface/IHumanScalpBinding";
import { prepareHumanHairCranium } from "../hair-surface/prepareHumanHairCranium";
import { prepareHumanScalpSurface } from "../hair-surface/prepareHumanScalpSurface";
import type { IHumanScalpHair } from "./IHumanScalpHair";
import { isHumanHairlineShaped } from "./isHumanHairlineShaped";
import { listHumanScalpHairRefusals } from "./listHumanScalpHairRefusals";
import { prepareHumanDrapedHair } from "./prepareHumanDrapedHair";
import { shapeHumanHairline } from "./shapeHumanHairline";

const DEGREE: number = Math.PI / 180;

/**
 * Cut one authored hair on a generated head, for every consumer of it.
 *
 * ESTIMATE: 1,601 cards 18 mm wide over 128 azimuth cells, the allocation whose
 * coverage the crop pilot inspected.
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
  const cranium: IHumanHairCranium = prepareHumanHairCranium(skin);
  const line: typeof boundary = hair.hairline === "round"
    ? boundary
    : shapeHumanHairline(hair.hairline, boundary, cranium.height);
  let binding: IHumanScalpBinding | undefined = prepareHumanScalpSurface(
    skin,
    line,
  );
  const result: IHumanScalpHair = prepareHumanDrapedHair(
    {
      generation: binding.generation,
      sample: (
        a: number,
        t: number,
      ): ReturnType<IHumanScalpBinding["sample"]> =>
        binding!.sample(a, t),
    },
    cranium,
    hair,
    { count: 1601, sectors: 128, width: 0.018, boundary: line },
  );
  binding = undefined;
  return result;
}

/**
 * Authored round hairline in degrees from the superior ray at forehead,
 * temples and nape. The generated cranial wall sets every radius.
 */
function boundary(azimuth: number): number {
  return (70 - 32 * Math.cos(azimuth)) * DEGREE;
}
