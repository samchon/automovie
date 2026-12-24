import type { IGarmentBind } from "./IGarmentBind";

/**
 * Read the axes of one face of a skin: along its first edge, off the face and
 * across the edge.
 *
 * Ported from Humanoit, `axes` in `src/clothing/pattern-fit.js` (revision
 * ab8ca9cf, MIT).
 *
 * @returns Unit axes, or `null` for a face without an area.
 */
export function frameGarmentFace(
  positions: ArrayLike<number>, [a, b, c]: Vector,
): readonly [Vector, Vector, Vector] | null {
  const to = (row: number): Vector => [
    positions[3 * row]! - positions[3 * a]!,
    positions[3 * row + 1]! - positions[3 * a + 1]!,
    positions[3 * row + 2]! - positions[3 * a + 2]!,
  ];
  const edge: Vector = to(b);
  const off: Vector = cross(to(c), edge);
  const [length, area]: [number, number] = [
    Math.hypot(...edge),
    Math.hypot(...off),
  ];
  if (!(length > 0 && area > 0)) return null;
  const along: Vector = [edge[0] / length, edge[1] / length, edge[2] / length];
  const out: Vector = [off[0] / area, off[1] / area, off[2] / area];
  return [along, out, cross(out, along)];
}

type Vector = IGarmentBind.Vector;

function cross(a: Vector, b: Vector): Vector {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}
