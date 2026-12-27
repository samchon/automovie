import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { boxPiece } from "../object-parts/boxPiece";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * A wooden fore-stock with a channel in which the lower half of a barrel lies.
 *
 * @param stock Its width, height and length, the half width and depth of the channel, the
 *   height of its top and the place of its rear end along `Z`, metres.
 */
export function stockChannel(stock: {
  readonly width: Measure;
  readonly height: Measure;
  readonly length: Measure;
  readonly clear: Measure;
  readonly y: Measure;
  readonly z: Measure;
}): Record<string, IObjectPart.IPiece> {
  const { width, height, length, clear, y } = stock;
  const z: Measure = plus(stock.z, times(0.5, length));
  const half: Measure = times(0.5, width);
  const cheek = (side: 1 | -1): IObjectPart.IPiece =>
    boxPiece([less(half, clear), height, length], {
      matter: "wood",
      at: [times(0.5 * side, plus(half, clear)), less(y, times(0.5, height)), z],
    });
  return {
    "fore-left": cheek(1),
    "fore-right": cheek(-1),
    "fore-keel": boxPiece([times(2, clear), less(height, clear), length], {
      matter: "wood",
      at: [0, less(y, times(0.5, plus(height, clear))), z],
    }),
  };
}
