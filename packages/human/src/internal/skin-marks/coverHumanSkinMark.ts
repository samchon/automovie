import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Share of a filter disc that one mark disc covers.
 *
 * Convolving a mark's indicator disc with a normalized disc filter gives the
 * filtered coverage at each point: the area of the two discs' intersection,
 * the lens of Weisstein ("Circle-Circle Intersection", MathWorld, eq. 14),
 * over the filter's area. The convolution conserves the integral, so a mark
 * keeps its area-weighted pigment however wide the filter, and a spot smaller
 * than the filter fades in peak instead of vanishing.
 *
 * @param radius Mark disc radius, millimetres, positive.
 * @param kernel Filter disc radius, millimetres, non-negative. Zero samples a
 *   point.
 * @param distance Distance from the mark centre, millimetres, non-negative.
 * @returns The covered share in `[0, 1]`.
 */
export function coverHumanSkinMark(
  radius: number,
  kernel: number,
  distance: number,
): number {
  if (distance >= radius + kernel) return 0;
  if (distance <= radius - kernel) return 1;
  if (distance <= kernel - radius) {
    const ratio: number = radius / kernel;
    return ratio * ratio;
  }
  // Here |radius - kernel| < distance < radius + kernel, so distance > 0.
  const d2: number = distance * distance;
  const r2: number = radius * radius;
  const k2: number = kernel * kernel;
  const alpha: number = AutoMovieGeometryMath.acos(
    clamp((d2 + r2 - k2) / (2 * distance * radius)),
  );
  const beta: number = AutoMovieGeometryMath.acos(
    clamp((d2 + k2 - r2) / (2 * distance * kernel)),
  );
  const product: number =
    (-distance + radius + kernel) *
    (distance + radius - kernel) *
    (distance - radius + kernel) *
    (distance + radius + kernel);
  const lens: number =
    r2 * alpha + k2 * beta - 0.5 * Math.sqrt(product > 0 ? product : 0);
  const share: number = lens / (Math.PI * k2);
  return share <= 0 ? 0 : share >= 1 ? 1 : share;
}

/** A cosine argument clamped against rounding to `[-1, 1]`. */
function clamp(value: number): number {
  return value <= -1 ? -1 : value >= 1 ? 1 : value;
}
