import type { IHeldPiece } from "./IHeldPiece";
import type { IWrenchCone } from "./IWrenchCone";

/**
 * Tells what the contacts of a piece can give, `at` seconds since its begin.
 *
 * `side` is the end of the piece that is asked about, or `null` between its ends. With
 * `free` any moment about the upright line counts as given.
 */
export type HeldCones = (
  group: number,
  piece: number,
  side: IHeldPiece.ISide | null,
  at: number,
  free: boolean,
) => IWrenchCone;
