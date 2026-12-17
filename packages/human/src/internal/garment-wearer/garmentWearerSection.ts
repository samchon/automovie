import { AutoMovieCoreGarmentWearer } from "@automovie/core";
import type { IAutoMovieGarmentSection, IAutoMovieGarmentWearer, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieHumanGarmentWearer as Wearer } from "../../generation/body/measurement/AutoMovieHumanGarmentWearer";

/** Publish the four measurements of the same oriented contour used by fitting. */
export function garmentWearerSection(
  wearer: IAutoMovieGarmentWearer,
  center: IAutoMovieVector3,
  segment: "pelvis" | "thorax" = "pelvis",
): Wearer.Result<IAutoMovieGarmentSection> {
  const result = AutoMovieCoreGarmentWearer.section(wearer, center, segment);
  if (!result.success) return result;
  const { frontLeft, frontRight, backLeft, backRight } = result.value;
  return { ...result, value: { center: result.value.center, frontLeft, frontRight, backLeft, backRight } };
}
