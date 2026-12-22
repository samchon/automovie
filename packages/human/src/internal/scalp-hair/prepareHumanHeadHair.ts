import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanScalpHair,
} from "@automovie/interface";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import type { IHumanScalpBinding } from "../hair-surface/IHumanScalpBinding";
import { prepareHumanHairCranium } from "../hair-surface/prepareHumanHairCranium";
import { prepareHumanScalpSurface } from "../hair-surface/prepareHumanScalpSurface";
import type { IHumanHairlineSkin } from "./IHumanHairlineSkin";
import type { IHumanScalpHair } from "./IHumanScalpHair";
import { allotHumanHairCards } from "./allotHumanHairCards";
import { isHumanHairlineShaped } from "./isHumanHairlineShaped";
import { listHumanScalpHairRefusals } from "./listHumanScalpHairRefusals";
import { prepareHumanDrapedHair } from "./prepareHumanDrapedHair";
import { prepareHumanHairline } from "./prepareHumanHairline";

/**
 * Cut one authored hair on a generated head, for every consumer of it.
 *
 * ESTIMATE: 128 azimuth cells, whose coverage the crop pilot inspected.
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
  skin: IHumanHairlineSkin & Pick<IAutoMovieHumanPreparedSkin, "restBones">,
  hair: IAutoMovieHumanScalpHair,
): IHumanScalpHair | null {
  // Refuse before the cranial index, the costly step of a new cut.
  const refusals: string[] = listHumanScalpHairRefusals(hair);
  if (refusals.length !== 0) throw new RangeError(refusals.join(" "));
  if (hair.length === 0) return null;
  if (!isHumanHairlineShaped(hair.hairline))
    throw new Error("Expected an admitted hairline.");
  const cranium: IHumanHairCranium = prepareHumanHairCranium(skin);
  let binding: IHumanScalpBinding | undefined = prepareHumanScalpSurface(
    skin,
    prepareHumanHairline(skin, hair.hairline, cranium.centre[1]),
    cranium.centre[0],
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
    { ...allotHumanHairCards(hair), sectors: 128, boundary: binding.extent },
  );
  binding = undefined;
  return result;
}
