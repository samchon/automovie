import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { boxPiece } from "../object-parts/boxPiece";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * A wooden fore-stock with a channel in which the lower half of a barrel lies.
 *
 * @param stock Its width, height and length, the half width and depth of the channel, the
 *   height of its top and the place of its rear end along `Z`, metres. `rod` leaves a second
 *   channel for a ramrod below the first one, between two depths under its top.
 */
export function stockChannel(stock: {
  readonly width: Measure;
  readonly height: Measure;
  readonly length: Measure;
  readonly clear: Measure;
  readonly y: Measure;
  readonly z: Measure;
  readonly rod?: { readonly from: Measure; readonly to: Measure };
}): Record<string, IObjectPart.IPiece> {
  const { width, height, length, clear, y, rod } = stock;
  const z: Measure = plus(stock.z, times(0.5, length));
  const half: Measure = times(0.5, width);
  const cheek = (side: 1 | -1): IObjectPart.IPiece =>
    boxPiece([less(half, clear), height, length], {
      matter: "wood",
      at: [times(times(0.5, side), plus(half, clear)), less(y, times(0.5, height)), z],
    });
  const between = (from: Measure, to: Measure): IObjectPart.IPiece =>
    boxPiece([times(2, clear), less(to, from), length], {
      matter: "wood",
      at: [0, less(y, times(0.5, plus(to, from))), z],
    });
  return {
    "fore-left": cheek(1),
    "fore-right": cheek(-1),
    ...(rod === undefined
      ? { "fore-keel": between(clear, height) }
      : { "fore-web": between(clear, rod.from), "fore-keel": between(rod.to, height) }),
  };
}
