import type { IAutoMovieFurnishingLayout } from "@automovie/interface";

import type { IFurnishingRectRect } from "./IFurnishingRectRect";
import type { IResolveFurnishingPiecesPiece } from "./IResolveFurnishingPiecesPiece";

/**
 * The room, its reservations and the pieces to place.
 */
export interface IResolveFurnishingPiecesProps {
  /**
   * Occurrence id that prefixes every refusal.
   */
  id: string;

  /**
   * The usable room in its own frame, centred on the origin.
   */
  room: IFurnishingRectRect;

  /**
   * The room's aisle in metres, the least default clearance width.
   */
  aisle: number;

  /**
   * Role-keyed absolute placements that replace a piece's relation.
   */
  overrides: IAutoMovieFurnishingLayout["overrides"];

  /**
   * The pieces by role, in resolution order.
   */
  pieces: Readonly<Record<string, IResolveFurnishingPiecesPiece>>;

  /**
   * Rectangles already blocked by label, extended with each piece and
   * clearance.
   */
  blocked: Map<string, IFurnishingRectRect>;
}
