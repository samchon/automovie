/** Retain the nonnegative roots of a transfer polynomial. */
export function addPositiveMotionTransferRoot(
  roots: number[],
  root: number,
): void {
  if (root >= 0) roots.push(root);
}
