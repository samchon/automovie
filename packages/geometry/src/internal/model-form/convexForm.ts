import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IModelForm } from "./IModelForm";
import { convexCell } from "./convexCell";

/** The convex solid around points that make up a whole form. Without a volume there is nothing to draw of it. */
export function convexForm(
  points: readonly IAutoMovieVector3[],
  moments: boolean = true,
): IModelForm {
  const cell: IModelForm | null = convexCell(points, moments);
  if (cell === null)
    throw new RangeError("The points of a convex form span no volume");
  return cell;
}
