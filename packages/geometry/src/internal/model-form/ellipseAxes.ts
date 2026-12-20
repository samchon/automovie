import type { IAutoMovieModelEllipticArc, IAutoMovieProfilePoint } from "@automovie/interface";

import { secondKind } from "../special-functions/ellipticIntegrals/secondKind";

/** Invert the strictly increasing perimeter for a known horizontal radius. */
export function ellipseAxes({ radii }: Pick<IAutoMovieModelEllipticArc, "radii">): IAutoMovieProfilePoint {
  const x: number = radii.x;
  if (!(x > 0 && Number.isFinite(x))) throw new RangeError("Expected a positive X radius");
  if ("y" in radii) {
    if (!(radii.y > 0 && Number.isFinite(radii.y))) throw new RangeError("Expected a positive Y radius");
    return radii;
  }
  const quarter: number = radii.perimeter / 4;
  if (!(quarter > x && Number.isFinite(quarter)))
    throw new RangeError("The perimeter must exceed twice the horizontal diameter");
  if (quarter === Math.PI / 2 * x) return { x, y: x };
  // The quarter length bounds either radius. Bisect until no distinct
  // representable midpoint remains, using the same integral as ovalSection.
  let low: number = 0;
  let high: number = quarter;
  for (;;) {
    const y: number = low + (high - low) / 2;
    if (y === low || y === high) return { x, y: high };
    const major = Math.max(x, y);
    const ratio = Math.min(x, y) / major;
    const value = major * secondKind(1 - ratio * ratio);
    if (value === quarter) return { x, y };
    if (value < quarter) low = y;
    else high = y;
  }
}
