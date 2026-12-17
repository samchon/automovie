import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieHumanF1Placement } from "../f1-contracts/IAutoMovieHumanF1Placement";
import type { IHumanPlacingTable } from "./IHumanPlacingTable";
import { resolveHumanPlacementPoint } from "./resolveHumanPlacementPoint";

/**
 * Map a numbered segment-local polyline (`<name>.0`, `<name>.1`, ...) into
 * figure-world millimetres (`Derived`: `SE(3)` rigid-body transport of each
 * indexed datum).
 */
export function resolveHumanPlacementPoints(
  table: IHumanPlacingTable,
  name: string,
  frames: IAutoMovieHumanF1Placement.IFrames,
): AutoMovieVector3Tuple[] {
  const out: AutoMovieVector3Tuple[] = [];
  while (table.points[name + "." + out.length] !== undefined)
    out.push(resolveHumanPlacementPoint(table, name + "." + out.length, frames));
  if (out.length === 0) throw new Error("placement has no polyline " + name);
  return out;
}
