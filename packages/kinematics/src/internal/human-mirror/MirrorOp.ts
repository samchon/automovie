import type { IMirrorSide } from "./IMirrorSide";
import type { IMirrorWalk } from "./IMirrorWalk";
import type { MirrorMeasure } from "./MirrorMeasure";

/**
 * How one field changes in the mirror image.
 *
 * `keep` leaves it, `side` names the other side, `negate` changes the sign of a
 * scalar, `swap` exchanges a left and right pair, and a measure reflects a
 * vector, a turn or a transform. The `local` forms act only on the performer's
 * own coordinates. A function decides by the object that holds the field.
 */
export type MirrorOp =
  | "keep"
  | "side"
  | "negate"
  | "localNegate"
  | "swap"
  | MirrorMeasure
  | { readonly local: MirrorMeasure }
  | IMirrorSide
  | ((
    value: unknown,
    owner: Readonly<Record<string, unknown>>,
    walk: IMirrorWalk,
  ) => unknown);
