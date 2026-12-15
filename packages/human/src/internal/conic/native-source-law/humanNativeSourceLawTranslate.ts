import type { IAutoMovieViewPart } from "@automovie/interface";

import type { AutoMovieHumanNativeScaleProfile } from "../../../generation/body/surface/AutoMovieHumanNativeScaleProfile";
import { humanNativeScaleProfileConstant } from "../../shape-curves/native-scale-profile/humanNativeScaleProfileConstant";
import { humanNativeSourceLawVarying } from "./humanNativeSourceLawVarying";

/**
 * Translate each complete section of a native top source in its own plane.
 * Supply local section displacements in millimetres and derivatives by
 * station in millimetres. The source needs touch offsets and zero
 * displacement at each closing pole. It retains its course and reliefs.
 */
export function humanNativeSourceLawTranslate(
  original: IAutoMovieViewPart,
  displacement: AutoMovieHumanNativeScaleProfile.ICentre,
): IAutoMovieViewPart {
  return humanNativeSourceLawVarying(
    original,
    original.axis,
    humanNativeScaleProfileConstant([1, 1]),
    original.reliefs ?? [],
    undefined,
    displacement,
  );
}
