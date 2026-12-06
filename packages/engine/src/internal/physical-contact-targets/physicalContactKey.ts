import type { IAutoMovieContactReceipt } from "@automovie/interface";

/**
 * The name of a receipt's shape pair: its two sides, each whole, in the
 * receipt's order.
 */
export function physicalContactKey(
  receipt: Pick<IAutoMovieContactReceipt, "a" | "b">,
): string {
  return JSON.stringify([JSON.stringify(receipt.a), JSON.stringify(receipt.b)]);
}
