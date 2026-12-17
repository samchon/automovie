import type {
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";

/**
 * The waistband is the only prescribed support. Arrange the free rows
 * along the same tape, preserving each row's own arc fractions and ease.
 * A displaced hip constrains the cloth through its contact planes. Using
 * its perimeter to steer the seams as well would twist the free drape.
 */
export function placeSkirtRings(
  cut: Skirt.ICut,
  section: readonly IAutoMovieVector2[],
  left: IAutoMovieVector3,
  p: Float64Array,
): boolean {
  const columns: number = cut.topology.rims[0]!.particles.length;
  if (section.length < 3) return false;
  const lengths: number[] = [];
  let perimeter: number = 0;
  let first: number = -1;
  let offset: number = 0;
  for (const [i, a] of section.entries()) {
    const b: IAutoMovieVector2 = section[(i + 1) % section.length]!;
    if (!(a.y * b.x - a.x * b.y > 0)) return false;
    const length: number = Math.hypot(b.x - a.x, b.y - a.y);
    lengths.push(length);
    perimeter += length;
    const from: number = a.x * left.x + a.y * left.z;
    const to: number = b.x * left.x + b.y * left.z;
    if (from <= 0 && to > 0) {
      first = i;
      offset = -from / (to - from) * length;
    }
  }
  if (first < 0) return false;
  for (const [row, circumference] of cut.circumferences.entries()) {
    const scale: number = circumference / perimeter;
    let distance: number = -offset;
    let column: number = 0;
    for (let i: number = 0; i <= section.length && column < columns; ++i) {
      const edge: number = (first + i) % section.length;
      const a: IAutoMovieVector2 = section[edge]!;
      const b: IAutoMovieVector2 = section[(edge + 1) % section.length]!;
      const length: number = lengths[edge]!;
      while (column < columns) {
        const k: number = row * columns + column;
        const arc: number = perimeter * cut.angles[k]! / (2 * Math.PI);
        if (arc > distance + length) break;
        const u: number = (arc - distance) / length;
        p[3 * k] = scale * (a.x + u * (b.x - a.x));
        p[3 * k + 2] = scale * (a.y + u * (b.y - a.y));
        ++column;
      }
      distance += length;
    }
    if (column !== columns) return false;
  }
  return true;
}
