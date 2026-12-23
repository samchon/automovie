import type { IAutoMovieStagedPlacementFree } from "./IAutoMovieStagedPlacementFree";
import type { IAutoMovieStagedPlacementHeld } from "./IAutoMovieStagedPlacementHeld";

/**
 * What gives a body its place over an interval.
 *
 * A held body follows its holder by a kept offset. So it cannot leave the
 * holder between two solved moments.
 */
export type IAutoMovieStagedPlacement =
  | IAutoMovieStagedPlacementFree
  | IAutoMovieStagedPlacementHeld;
