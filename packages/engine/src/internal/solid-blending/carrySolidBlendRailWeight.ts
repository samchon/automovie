export function carrySolidBlendRailWeight(t: number): [number, number, number] {
  return [
    t ** 3 * (10 - 15 * t + 6 * t * t),
    30 * t * t * (1 - t) ** 2,
    60 * t * (1 - t) * (1 - 2 * t),
  ];
}
