import { squareOf } from "../scalar-arithmetic/squareOf";
import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import { upperSum } from "../shape-separation/upperSum";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import { buildSurfaceGapNodes } from "./buildSurfaceGapNodes";
import { encloseSurfaceGapNodes } from "./encloseSurfaceGapNodes";

/** Take convex parts in the form in which gaps are read. */
export function packSurfaceGapParts(
  cores: readonly ISeparationCore[],
): ISurfaceGapBody {
  const boxes: Float64Array = new Float64Array(6 * cores.length);
  for (const [part, core] of cores.entries()) {
    const { count, radius, disc } = core;
    const local = core.corners ?? core.offsets;
    const vertices = local ?? core.vertices;
    for (let axis: number = 0; axis < 3; ++axis) {
      let low: number = Infinity, high: number = -Infinity;
      for (let o: number = 0; o < count; ++o) {
        low = Math.min(low, vertices[3 * o + axis]!);
        high = Math.max(high, vertices[3 * o + axis]!);
      }
      const wide: number = upperSum(radius, core.turnError ?? 0) +
        (disc === null ? 0 : disc.radius * Math.sqrt(Math.max(0, 1 - squareOf(disc.axis[axis]!))));
      const origin: number = local ? (core.origin ?? core.centre)[axis]! : 0;
      boxes[6 * part + axis] = -upperSum(-origin, upperSum(-low, wide));
      boxes[6 * part + 3 + axis] = upperSum(origin, upperSum(high, wide));
    }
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
