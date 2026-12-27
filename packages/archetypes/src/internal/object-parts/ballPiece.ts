import type { IObjectPart } from "./IObjectPart";
import { product } from "./product";

/**
 * A ball about its own middle.
 *
 * @param radius Its radius, metres.
 * @param more Its place, matter and mass.
 */
export function ballPiece(
  radius: IObjectPart.Measure,
  more: Omit<IObjectPart.IPiece, "shape" | "volume">,
): IObjectPart.IPiece {
  return {
    ...more,
    shape: { type: "sphere", radius },
    volume: product<string>((4 / 3) * Math.PI, radius, radius, radius),
  };
}
