import { CART_READINGS } from "./CART_READINGS";
import type { ICartHarnessLine } from "./ICartHarnessLine";

/**
 * The straps between a horse in harness and its cart. A trace is the harness's
 * own strap. A driving line is a 3/4 in leather rein, laid from the bit through
 * the rings on the breastplate's neck strap, then the saddle's terrets, to the
 * cart's line grip (Harness Stuff).
 */
export function cartHarnessLines(
  traceRadius: number,
): readonly Readonly<ICartHarnessLine>[] {
  return [
    {
      id: "trace-left",
      radius: traceRadius,
      horse: ["leftDraft"],
      cart: "leftTrace",
    },
    {
      id: "trace-right",
      radius: traceRadius,
      horse: ["rightDraft"],
      cart: "rightTrace",
    },
    {
      id: "line-left",
      radius: CART_READINGS.lineRadius,
      length: CART_READINGS.lineLength,
      horse: ["leftBit", "leftRing", "leftTerret"],
      cart: "leftLineGrip",
    },
    {
      id: "line-right",
      radius: CART_READINGS.lineRadius,
      length: CART_READINGS.lineLength,
      horse: ["rightBit", "rightRing", "rightTerret"],
      cart: "rightLineGrip",
    },
  ];
}
