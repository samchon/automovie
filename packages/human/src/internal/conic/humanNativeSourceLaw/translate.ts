import type { IAutoMovieViewPart } from "@automovie/interface";
import { AutoMovieHumanNativeScaleProfile } from "../../../generation/AutoMovieHumanNativeScaleProfile";

import { varying } from "./varying";

export function translate(
  original: IAutoMovieViewPart,
  displacement: AutoMovieHumanNativeScaleProfile.ICentre,
): IAutoMovieViewPart {
  return varying(
    original,
    original.axis,
    AutoMovieHumanNativeScaleProfile.constant([1, 1]),
    original.reliefs ?? [],
    undefined,
    displacement,
  );
}
