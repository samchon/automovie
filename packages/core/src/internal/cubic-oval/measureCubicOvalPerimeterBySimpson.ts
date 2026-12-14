/**
 * Approximate the four-quarter cubic perimeter by composite Simpson quadrature
 * with the retained sqrt(2) handle formula over an even interval count per
 * quarter.
 */
export function measureCubicOvalPerimeterBySimpson(
  breadth: number,
  depth: number,
  intervals: number = 256,
): number {
  if (breadth <= 0 || depth <= 0 || intervals < 2 || intervals % 2 !== 0)
    throw new Error(
      "Positive cubic ellipse dimensions and even quadrature count required",
    );
  const a: number = breadth / 2;
  const b: number = depth / 2;
  const k: number = (4 * (Math.sqrt(2) - 1)) / 3;
  let sum: number = 0;
  for (let i: number = 0; i <= intervals; i++) {
    const t: number = i / intervals;
    const dx: number = 3 * (2 * (1 - t) * t * (k * a - a) - t * t * k * a);
    const dz: number =
      3 * ((1 - t) ** 2 * k * b + 2 * (1 - t) * t * (b - k * b));
    sum +=
      (i === 0 || i === intervals ? 1 : i % 2 ? 4 : 2) * Math.hypot(dx, dz);
  }
  return (4 * sum) / (3 * intervals);
}
