export function rounded(s: number, c: number, w: number): [number, number, number] {
  if (w === 0) return s <= c ? [0, 0, 0] : [s - c, 1, 0];
  const x: number = (s - c + w) / (2 * w);
  if (x <= 0) return [0, 0, 0];
  if (x >= 1) return [s - c, 1, 0];
  return [
    2 * w * x * x * x * x * (2.5 + x * (-3 + x)),
    x * x * x * (10 + x * (-15 + 6 * x)),
    (30 * x * x * (1 - x) * (1 - x)) / (2 * w),
  ];
}
