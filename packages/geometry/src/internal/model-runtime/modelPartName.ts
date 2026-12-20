import type { IAutoMovieModelAnchor } from "@automovie/interface";

export function modelPartName(part: IAutoMovieModelAnchor["part"]): string | null {
  if (typeof part === "string" || part === null) return part;
  if (part.path.length !== 1) throw new RangeError("Resolve the nested assembly path before part lookup");
  return part.path[0];
}
