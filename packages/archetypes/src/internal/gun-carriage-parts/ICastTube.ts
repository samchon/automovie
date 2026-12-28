import type { IObjectPart } from "../object-parts/IObjectPart";

/** A cast tube with its two openings, and the outside radius of its breech, metres. */
export interface ICastTube {
  readonly piece: IObjectPart.IPiece;
  readonly sites: Readonly<Record<"mouth" | "vent", IObjectPart.ISite>>;
  readonly outer: IObjectPart.Measure;
}
