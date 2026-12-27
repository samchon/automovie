/**
 * Way from a point inside an upright ellipse to its line.
 *
 * @param bounds The farthest points of the ellipse to each side.
 * @param point To the left and to the front.
 * @param out Direction of the way, of length 1.
 */
export function reachHumanOval(
  { inside, outside, front, back }: { readonly inside: number; readonly outside: number; readonly front: number; readonly back: number },
  [left, ahead]: readonly [left: number, ahead: number], [across, along]: readonly [left: number, ahead: number],
): number {
  const [broad, deep]: [number, number] = [
    (outside - inside) / 2,
    (front - back) / 2,
  ];
  const [x, z]: [number, number] = [
    (left - (inside + outside) / 2) / broad,
    (ahead - (front + back) / 2) / deep,
  ];
  const [dx, dz]: [number, number] = [across / broad, along / deep];
  const [square, half]: [number, number] = [dx * dx + dz * dz, x * dx + z * dz];
  return (Math.sqrt(half * half + square * (1 - x * x - z * z)) -
    half) /
    square;
}
