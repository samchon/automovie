import type { IAutoMovieFurnishingLayout } from "@automovie/interface";
import * as FurnishingRect from "../FurnishingRect";

import type { IPiece } from "./IPiece";

/**
 * The room, its reservations and the pieces to place.
 */
export interface IProps {
  /*
   * Occurrence id that prefixes every refusal.
   */
  id: string;

  /*
   * The usable room in its own frame, centred on the origin.
   */
  room: FurnishingRect.IRect;

  /*
   * The room's aisle in metres, the least default clearance width.
   */
  aisle: number;

  /*
   * Role-keyed absolute placements that replace a piece's relation.
   */
  overrides: IAutoMovieFurnishingLayout["overrides"];

  /*
   * The pieces by role, in resolution order.
   */
  pieces: Readonly<Record<string, IPiece>>;

  /*
   * Rectangles already blocked by label, extended with each piece and
   * clearance.
   */
  blocked: Map<string, FurnishingRect.IRect>;
}
