export function sink(
  side: number,
  drop: number,
  w: number,
  z: number,
): number {
  let [a, b]: [number, number] = [0, 1];
  for (let i: number = 0; i < 48; ++i) {
    const t: number = (a + b) / 2;
    if (
      (side * (2 * w * t * (1 - t) + t * t)) /
        ((1 - t) * (1 - t) + 2 * w * t * (1 - t) + t * t) <
      z
    )
      a = t;
    else b = t;
  }
  const t: number = (a + b) / 2;
  return (drop * t * t) / ((1 - t) * (1 - t) + 2 * w * t * (1 - t) + t * t);
}
