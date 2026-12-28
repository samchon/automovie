import type { IConvexCore } from "./IConvexCore";

/**
 * Write the vertex of a core that lies farthest along a direction of its own frame.
 *
 * @param out Takes x, y and z from `at` on.
 * @returns A number that no other vertex of the core has.
 */
export function readConvexCoreVertex(
  core: IConvexCore,
  x: number,
  y: number,
  z: number,
  out: Float64Array,
  at: number,
): number {
  if (core.kind === "hull") {
    const { coords } = core;
    const id = core.support(x, y, z, (i) =>
      coords[3 * i]! * x + coords[3 * i + 1]! * y + coords[3 * i + 2]! * z);
    out[at] = coords[3 * id]!;
    out[at + 1] = coords[3 * id + 1]!;
    out[at + 2] = coords[3 * id + 2]!;
    return id;
  }
  if (core.kind === "box") {
    out[at] = x >= 0 ? core.hx : -core.hx;
    out[at + 1] = y >= 0 ? core.hy : -core.hy;
    out[at + 2] = z >= 0 ? core.hz : -core.hz;
    return (x >= 0 ? 1 : 0) | (y >= 0 ? 2 : 0) | (z >= 0 ? 4 : 0);
  }
  out[at] = 0;
  out[at + 1] = 0;
  out[at + 2] = 0;
  if (core.kind === "sphere") return 0;
  out[at + 1] = y >= 0 ? core.halfLength : -core.halfLength;
  return y >= 0 ? 1 : 0;
}
