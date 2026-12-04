export function halfLeast(angle: number, reach: number): number {
  if (angle < 0 || reach < 0) throw new Error("turn rule needs a nonnegative angle and reach");
  return (15 / 16) * angle * reach;
}
