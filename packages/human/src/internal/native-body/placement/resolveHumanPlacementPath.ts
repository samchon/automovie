import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieHumanF1Placement } from "../f1-contracts/IAutoMovieHumanF1Placement";
import type { IHumanPlacingTable } from "./IHumanPlacingTable";
import { resolveHumanPlacementPoint } from "./resolveHumanPlacementPoint";

/**
 * Map every centre datum of a named conic family path into figure-world
 * millimetres at the supplied frames and optional local coordinate overrides
 * (`Derived`: `SE(3)` rigid transport of ordered path centres).
 */
export function resolveHumanPlacementPath(
  table: IHumanPlacingTable,
  family: string,
  frames: IAutoMovieHumanF1Placement.IFrames,
  locals?: IAutoMovieHumanF1Placement.ILocals,
): AutoMovieVector3Tuple[] {
  const names: readonly string[] | undefined = table.paths[family];
  if (names === undefined)
    throw new Error("placement has no path for " + family);
  return names.map((name: string): AutoMovieVector3Tuple =>
    resolveHumanPlacementPoint(table, name, frames, locals),
  );
}
