import type { PrepareSplitForkSkinField } from "./PrepareSplitForkSkinField";

export function prepareSplitForkSkinMultiply(
  a: PrepareSplitForkSkinField,
  b: PrepareSplitForkSkinField,
): PrepareSplitForkSkinField {
  return [
    a[0] * b[0],
    a[0] * b[1] + a[1] * b[0],
    a[0] * b[2] + a[2] * b[0],
    a[0] * b[3] + 2 * a[1] * b[1] + a[3] * b[0],
    a[0] * b[4] + a[1] * b[2] + a[2] * b[1] + a[4] * b[0],
    a[0] * b[5] + 2 * a[2] * b[2] + a[5] * b[0],
  ];
}
