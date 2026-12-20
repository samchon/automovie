import type { PrepareSplitForkSkinPair } from "./PrepareSplitForkSkinPair";

export function prepareSplitForkSkinDot(
  a: PrepareSplitForkSkinPair,
  b: PrepareSplitForkSkinPair,
): number {
  return a[0] * b[0] + a[1] * b[1];
}
