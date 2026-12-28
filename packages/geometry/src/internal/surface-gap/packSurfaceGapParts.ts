import { squareOf } from "../scalar-arithmetic/squareOf";
import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import { buildSurfaceGapNodes } from "./buildSurfaceGapNodes";
import { encloseSurfaceGapNodes } from "./encloseSurfaceGapNodes";

/** Take convex parts in the form in which gaps are read. */
export function packSurfaceGapParts(
  cores: readonly ISeparationCore[],
): ISurfaceGapBody {
  const boxes: Float64Array = new Float64Array(6 * cores.length);
  for (const [part, { count, vertices, radius, disc }] of cores.entries())
    for (let axis: number = 0; axis < 3; ++axis) {
      let low: number = Infinity, high: number = -Infinity;
      for (let o: number = 0; o < count; ++o) {
        low = Math.min(low, vertices[3 * o + axis]!);
        high = Math.max(high, vertices[3 * o + axis]!);
      }
      const wide: number = radius +
        (disc === null ? 0 : disc.radius * Math.sqrt(Math.max(0, 1 - squareOf(disc.axis[axis]!))));
      boxes[6 * part + axis] = low - wide;
      boxes[6 * part + 3 + axis] = high + wide;
    }
  const { nodes, skips, order } = buildSurfaceGapNodes(boxes);
  const ordered: readonly ISeparationCore[] = Array.from(
    order,
    (part) => cores[part]!,
  );
  return {
    nodes,
    skips,
    cores: ordered,
    corners: new Float64Array(0),
    holds: "nothing",
    seeds: Float64Array.from(
      ordered.flatMap(({ vertices }) => [
        vertices[0]!,
        vertices[1]!,
        vertices[2]!,
      ]),
    ),
    floor: null,
    ...encloseSurfaceGapNodes(nodes),
    spread: 0,
  };
}
