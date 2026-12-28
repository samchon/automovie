import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { bodyGrip } from "../object-parts/bodyGrip";
import { rodPiece } from "../object-parts/rodPiece";

/**
 * An upright round shaft on the tool's axis, and the grip over its whole length.
 *
 * @param foot The height of its lower end, metres.
 * @param end The height of its upper end, metres.
 */
export function shaftPiece(
  foot: IObjectPart.Measure,
  end: IObjectPart.Measure,
  radius: IObjectPart.Measure,
  matter: IObjectPart.Matter,
): { readonly piece: IObjectPart.IPiece; readonly grip: IObjectPart.ISite } {
  const length: IObjectPart.Measure = difference<string>(end, foot);
  const at: IObjectPart.Point = [0, scaled<string>(0.5, sum<string>(foot, end)), 0];
  return {
    piece: rodPiece(radius, length, { matter, at }),
    grip: bodyGrip(at, "y-z", length, radius, { matter }),
  };
}
