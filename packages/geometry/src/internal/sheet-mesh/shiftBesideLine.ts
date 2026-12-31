import type { IAutoMovieVector3 } from "@automovie/interface";

import { addScaled } from "../vectors/vector3";
import type { ISheetLine } from "./ISheetLine";

/** Shift a place in the plane of a piece along a line on it and to its left side. */
export function shiftBesideLine(
  { form, way }: Pick<ISheetLine, "form" | "way">,
  place: IAutoMovieVector3,
  along: number,
  beside: number,
): IAutoMovieVector3 {
  return addScaled(
    addScaled(place, form.along, way.x * along - way.z * beside),
    form.across,
    way.z * along + way.x * beside,
  );
}
