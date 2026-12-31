import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISheetLine } from "./ISheetLine";
import { flatOf } from "./flatOf";

/** Read how far a place lies along a line on a sheet and beside it, on the left in the axes of the plane, metres. */
export function readAlongLine(
  { form, from, way }: Pick<ISheetLine, "form" | "from" | "way">,
  place: IAutoMovieVector3,
): { readonly along: number; readonly beside: number } {
  const { x, z }: IAutoMovieVector3 = flatOf(form, place);
  const dx: number = x - from.x;
  const dz: number = z - from.z;
  return {
    along: way.x * dx + way.z * dz,
    beside: way.x * dz - way.z * dx,
  };
}
