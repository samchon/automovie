export function prepareOutside(
  c: readonly number[],
): (value: number) => number {
  const b0: number = c[0]!;
  const b1: number = b0 + c[1]! / 3;
  const b2: number = b1 + (c[1]! + c[2]!) / 3;
  const b3: number = b0 + c[1]! + c[2]! + c[3]!;
  const least: number = Math.min(b0, b1, b2, b3);
  const most: number = Math.max(b0, b1, b2, b3);
  return (value: number): number => Math.max(0, least - value, value - most);
}
