import type {
  IAutoMovieHumanPigmentation,
  IAutoMovieHumanPreparedSkin,
} from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../model";
import type { IHumanEyeGlobeSource } from "../head/eye-globe/IHumanEyeGlobeSource";
import type { IHumanTexturedSkin } from "../skin-appearance/IHumanTexturedSkin";
import { prepareHumanTexturedSkin } from "../skin-appearance/prepareHumanTexturedSkin";
import type { IHumanAppearanceModel } from "./IHumanAppearanceModel";
import type { IHumanAppearanceSource } from "./IHumanAppearanceSource";
import { prepareHumanAppearanceModel } from "./prepareHumanAppearanceModel";

/**
 * Put one person's whole authored appearance into one self-contained model.
 *
 * Pigment, skin finish and irises colour the body first. Scalp hair, brows and
 * lashes then join as parts. A person without pigmentation and skin finish
 * keeps the prepared body, and one without any appearance gets the prepared
 * model itself.
 *
 * @param prepared Immutable prepared skin, before or after its archive.
 * @param author Authored pigmentation and appearance, and the head whose eyeballs were measured.
 * @param size Edge of the skin images in pixels. Omitted, it follows from the size of the person.
 * @returns The person as near to the authored one as can be drawn, and a finding
 *   for every departure.
 */
export function dressHumanSkin(
  prepared: IAutoMovieHumanPreparedSkin,
  author: { appearance?: IHumanAppearanceSource; pigmentation?: IAutoMovieHumanPigmentation; head?: IHumanEyeGlobeSource },
  size?: number,
  factories?: IAutoMovieHumanPartFactories,
): IHumanAppearanceModel {
  const bare: boolean =
    author.pigmentation === undefined && author.appearance?.skin === undefined;
  const body: Pick<IHumanTexturedSkin, "model"> & Partial<Pick<IHumanTexturedSkin, "findings">> = bare
    ? prepared
    : prepareHumanTexturedSkin(prepared, author, size);
  const worn: IHumanAppearanceModel = prepareHumanAppearanceModel(prepared, body, factories)(
    author.appearance ?? {},
  );
  return { ...worn, findings: [...(body.findings ?? []), ...worn.findings] };
}
