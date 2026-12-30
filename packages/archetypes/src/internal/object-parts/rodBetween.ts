import { spanning } from "../part-templates/mechanism/spanning";
import type { IObjectPart } from "./IObjectPart";

/**
 * A round rod or pipe between two end centres in the object's rest frame.
 * Its carrier moves both ends together. Geometry places the wall and its drawing.
 */
export function rodBetween(
  radius: IObjectPart.Measure,
  from: IObjectPart.Point,
  to: IObjectPart.Point,
  more: Omit<IObjectPart.IPiece, "shape" | "at" | "turn" | "facing"> & {
    readonly bore?: IObjectPart.Measure;
  },
): IObjectPart.IPiece {
  const { bore = 0, ...rest } = more;
  const end = { outer: radius, inner: bore };
  return {
    ...rest,
    shape: { ...spanning(from, to), wall: { from: end, to: end } },
  };
}
