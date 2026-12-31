import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";


import { GARMENT_LANES } from "./GARMENT_LANES";
import type { IGarmentSection } from "./IGarmentSection";

/** Chord between adjacent radial directions on the unit circle. */
const CHORD: number = 2 * sinBinary64(Math.PI / GARMENT_LANES);
const SQUARE: number = CHORD * CHORD;

/**
 * Find the radial offset in metres that gives the sampled outline the width of its cloth.
 *
 * An edge between radii a and b has squared length (a - b)² + ab times the
 * squared unit chord. Each edge length is a convex increasing function of
 * their shared offset. Newton's first step from the minimum therefore reaches
 * or exceeds the target. Subsequent steps decrease towards it.
 */
export function fitGarmentOutline(
  { radii }: IGarmentSection,
  minimum: number,
  width: number,
): number {
  if (width <= 0) return minimum;
  let offset: number = minimum;
  let upper: number = Infinity;
  for (;;) {
    let length: number = 0;
    let slope: number = 0;
    for (let i: number = 0; i < GARMENT_LANES; ++i) {
      const a: number = radii[i]! + offset;
      const b: number = radii[(i + 1) % GARMENT_LANES]! + offset;
      // Divide by the larger radius before squaring, in any length unit.
      const scale: number = Math.max(a, b);
      if (scale === 0) {
        slope += CHORD;
        continue;
      }
      const delta: number = (a - b) / scale;
      const edge: number = Math.sqrt(
        delta * delta + SQUARE * (a / scale) * (b / scale),
      );
      length += scale * edge;
      slope += SQUARE * (a / scale + b / scale) / (2 * edge);
    }
    if (offset === minimum && length >= width) return minimum;
    // The perimeter sums one rounded length per lane.
    if (Math.abs(length - width) <= GARMENT_LANES * Number.EPSILON * width)
      return offset;
    if (length > width) upper = offset;
    if (slope <= 0) return offset;
    const next: number = offset + (width - length) / slope;
    if (next > minimum && next < upper && next !== offset) offset = next;
    else return offset;
  }
}
