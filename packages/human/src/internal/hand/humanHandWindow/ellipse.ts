export function ellipse(u: number, v: number): number {
  const q: number = 1 - u * u - v * v;
  return q <= 0 ? 0 : q ** 3;
}
