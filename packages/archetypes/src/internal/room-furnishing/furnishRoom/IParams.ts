import type { IAutoMovieFurnishingLayout } from "@automovie/interface";
import { type IPiece } from "../resolveFurnishingPieces";

import type { IGrid } from "./IGrid";

/**
 * The room, its related pieces and any repeated group.
 */
export interface IParams {
  /*
   * Room and override declarations.
   */
  layout: IAutoMovieFurnishingLayout;

  /*
   * Pieces placed by relation, by role, resolved in record order before the
   * grid.
   */
  pieces?: Readonly<Record<string, IPiece>>;

  /*
   * The repeated group, when the room has one.
   */
  grid?: IGrid;
}
