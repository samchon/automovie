import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IModelSource } from "./IModelSource";
import { partPlace } from "./partPlace";

/** Whether a part that lies on limp matter stays stiff and weighs at its place. Otherwise its weight is spread over the whole. */
export function weighsAtPlace(
  source: Pick<IModelSource, "features" | "moments" | "solids">,
  part: string,
  place?: IAutoMovieVector3 | null | ReturnType<typeof partPlace.reader>,
): boolean {
  if (!source.solids[part]?.length) return false;
  if (typeof place === "function") return place(part) !== null;
  return (place === undefined ? partPlace(source, part) : place) !== null;
}
