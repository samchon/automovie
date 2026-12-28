import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { cross } from "../vectors/tuple3/cross";
import type { IMeshBind } from "./IMeshBind";

/**
 * Read the axes of one face of a skin: along its first edge, off the face and
 * across the edge.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the axes of a face, ported
 *
 * @returns Unit axes, or `null` for a face without an area.
 */
export function frameMeshFace(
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
    hypotBinary64(edge[0], edge[1], edge[2]),
    hypotBinary64(off[0], off[1], off[2]),
  ];
  if (length > 0 && area > 0) {
    const along: Vector = [
      edge[0] / length,
      edge[1] / length,
      edge[2] / length,
    ];
    const out: Vector = [off[0] / area, off[1] / area, off[2] / area];
    return [along, out, cross(out, along)];
  }
  return null;
}

type Vector = IMeshBind.Vector;
