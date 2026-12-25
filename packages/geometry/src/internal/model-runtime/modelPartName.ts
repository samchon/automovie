import type { IAutoMovieModelAnchor } from "@automovie/interface";

export function modelPartName(
  part: IAutoMovieModelAnchor["part"],
): string | null {
  if (typeof part === "string" || part === null) return part;
  if (!part.path.length)
    throw new RangeError("An assembly path needs a part name");
  return part.path[0];
}
