/**
 * How far the conic from a level crown to an upright side extreme has fallen
 * a distance from the median line. The conic is the rational quadratic on the
 * crown `(0, 0)`, the corner `(side, 0)` and the side extreme `(side, drop)`
 * with the middle weight `w`: at parameter `t` it stands `side (2 w t (1 - t)
 * + t^2) / D` from the median line and `drop t^2 / D` under the crown, `D =
 * (1 - t)^2 + 2 w t (1 - t) + t^2`.
 */
export function humanNailSink(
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
