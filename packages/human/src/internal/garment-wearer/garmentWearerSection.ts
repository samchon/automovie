import { AutoMovieCoreGarmentWearer } from "@automovie/core";
import type {
  IAutoMovieGarmentSection,
  IAutoMovieGarmentWearer,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieHumanGarmentWearer as Wearer } from "../../generation/body/measurement/AutoMovieHumanGarmentWearer";

/** A neutral binding only builds its section index on first demand. */
export function garmentWearerSection(
  wearer: IAutoMovieGarmentWearer,
  segment: "pelvis" | "thorax" = "pelvis",
): (center: IAutoMovieVector3) => Wearer.Result<IAutoMovieGarmentSection> {
  let cut: ReturnType<typeof AutoMovieCoreGarmentWearer.prepareSection> | undefined;
  return (center) => {
    cut ??= AutoMovieCoreGarmentWearer.prepareSection(wearer, segment);
    const result = cut(center);
    if (!result.success) return result;
    const { frontLeft, frontRight, backLeft, backRight } = result.value;
    return {
      ...result,
      value: {
        center: result.value.center,
        frontLeft,
        frontRight,
        backLeft,
        backRight,
      },
    };
  };
}
