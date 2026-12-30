import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { orient2d } from "../binary64/orient2d";
import { dot, normalize, scale, subtract } from "../vectors/vector3";
import type { IRestCorner } from "./IRestCorner";
import type { IRestTip } from "./IRestTip";

/**
 * Find where a thing tips that touches the ground with these corners, or null when it stays.
 *
 * It tips about the place of its support that is nearest to the point under its centre of mass: about an edge
 * of the outline, or about one corner. Right above the border of its support it still stays when a turn would
 * lift the centre, as for a ball or a rod whose mass lies low.
 *
 * @param support Convex outline of the touching corners seen from above, one, two or more of them, in order.
 * @param tolerance Distance within which two places are one, metres.
 */
export function findRestTip(
  support: readonly IRestCorner[],
  tolerance: number,
): IRestTip | null {
  const first: IRestCorner = support[0]!;
  if (support.length === 1) return aboutCorner(first);

  // The outline turns one way round. The sign of its area tells which side of an edge is outside.
  let area: number = 0;
  for (let at: number = 2; area === 0 && at < support.length; ++at) {
    const a: IRestCorner = support[at - 1]!;
    const b: IRestCorner = support[at]!;
    area = orient2d(first.x, first.z, a.x, a.z, b.x, b.z);
  }
  const way: number = area < 0 ? -1 : 1;

  let outside: number = -Infinity;
  let border: { start: IRestCorner; end: IRestCorner; out: IAutoMovieVector3 } | undefined;
  let nearest: number = Infinity;
  let tip: IRestTip | undefined;
  // Two corners have one edge, and more have as many as corners.
  for (let at: number = support.length === 2
    ? 1
    : 0; at < support.length; ++at) {
    const start: IRestCorner = support[at]!;
    const end: IRestCorner = support[(at + 1) % support.length]!;
    const x: number = end.x - start.x;
    const z: number = end.z - start.z;
    const length: number = hypotBinary64(x, z);
    if (length <= tolerance) continue;
    const out: IAutoMovieVector3 = {
      x: (way * z) / length,
      y: 0,
      z: (-way * x) / length,
    };
    const beyond: number = -(out.x * start.x + out.z * start.z);
    if (beyond > outside) {
      outside = beyond;
      border = { start, end, out };
    }
    const along: number = -(start.x * (x / length) + start.z * (z / length));
    const corner: IRestCorner | null = along <= 0
      ? start
      : along >= length
        ? end
        : null;
    const distance: number = corner
      ? hypotBinary64(corner.x, corner.z)
      : Math.abs(beyond);
    if (distance >= nearest) continue;
    nearest = distance;
    tip = corner
      ? leaning(corner, distance)
      : aboutEdge(start, end, beyond < 0 ? scale(out, -1) : out, false);
  }
  if (!border || !tip) return aboutCorner(first);
  if (support.length > 2 && outside < -tolerance) return null;
  if (nearest > tolerance) return tip;
  const fall: IRestTip = aboutEdge(border.start, border.end, border.out, true);
  return stays(fall) ? null : fall;

  function aboutCorner(corner: IRestCorner): IRestTip | null {
    const distance: number = hypotBinary64(corner.x, corner.z);
    if (distance > tolerance) return leaning(corner, distance);
    const fall: IRestTip = {
      pivot: corner,
      axis: { x: 0, y: 0, z: -1 },
      balanced: true,
    };
    return stays(fall) ? null : fall;
  }

  /** The centre leans away from the corner. */
  function leaning(corner: IRestCorner, distance: number): IRestTip {
    return {
      pivot: corner,
      axis: { x: -corner.z / distance, y: 0, z: corner.x / distance },
      balanced: false,
    };
  }

  /** @param out Horizontal direction in which the centre falls. */
  function aboutEdge(
    start: IRestCorner,
    end: IRestCorner,
    out: IAutoMovieVector3,
    balanced: boolean,
  ): IRestTip {
    const axis: IAutoMovieVector3 = normalize(subtract(end, start));
    const forward: boolean = axis.x * out.z - axis.z * out.x > 0;
    return { pivot: start, axis: forward ? axis : scale(axis, -1), balanced };
  }

  /** Whether the centre is no higher than the middle of the round that it would roll on. */
  function stays({ pivot, axis }: IRestTip): boolean {
    return pivot.y - axis.y * dot(axis, pivot) >= -tolerance;
  }
}
