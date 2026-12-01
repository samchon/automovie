import type {
  IAutoMovieProjectionIntervals,
  IAutoMovieTriangleAttachmentContactBound,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { adjacentFloat64 } from "../../math/internal/adjacentFloat64";
import { overflowsBinary64 } from "../../math/internal/overflowsBinary64";
import { measureProjectionIntervals } from "./measureProjectionIntervals";

/*
 * Bound how far from its root any contact of an anchored fan with one support
 * triangle can lie.
 *
 * `fan[0]` is the root, already registered on the support by the caller's
 * canonical seat check, and `fan[1]` and `fan[2]` are the row's actual corners;
 * `support` is one original host triangle. Both are metres in one frame and are
 * only read. The function trusts the root's registration and says nothing about
 * any other host triangle, which needs its own strict separation proof; the
 * resident separation query supplies both.
 *
 * The support's stored face normal is only a direction. Outward intervals
 * enclose the whole support slab along it; with H its top, the root's deficit
 * is delta = max(0, H - root low) and the corners' smallest clearance above H
 * is s. When s > 0, a contact point's combined non-root barycentric weight is
 * at most delta / (delta + s), so its distance from the root is at most that
 * weight times the larger corner L1 distance from the root. A shallow emergence
 * therefore enlarges the cap through the explicit denominator. A nonpositive s
 * or a collapsed support leaves the proof false. Neither the winding nor the
 * cap says anything about tissue volume or burial.
 *
 * Throws when either triangle is not three vertices, when the support's
 * edge differences overflow, or, through the shared enclosure arithmetic, when
 * an enclosure step overflows.
 * Parameter fan: Root followed by the two row corners.
 * Parameter support: One original host triangle.
 * Returns: The proof flag, the cap in metres, and the slab quantities behind
 * it.
 */
export function boundTriangleAttachmentContact(
  fan: readonly IAutoMovieVector3[],
  support: readonly IAutoMovieVector3[],
): IAutoMovieTriangleAttachmentContactBound {
  const vertices: IAutoMovieVector3[] = [...support, ...fan];
  if (
    fan.length !== 3 ||
    support.length !== 3 ||
    !vertices.every(
      (p: IAutoMovieVector3 | undefined | null): boolean =>
        p !== undefined && p !== null,
    )
  )
    throw new Error(
      "Attachment contact needs complete fan and support triangles.",
    );
  const u: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    support[1]!,
    support[0]!,
  );
  const v: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    support[2]!,
    support[0]!,
  );
  const scale: number = Math.max(
    Math.abs(u.x),
    Math.abs(u.y),
    Math.abs(u.z),
    Math.abs(v.x),
    Math.abs(v.y),
    Math.abs(v.z),
  );
  // A support difference of finite corners can overflow binary64.
  if (overflowsBinary64(scale))
    throw new Error("Attachment support differences must remain finite.");
  if (scale === 0)
    return { proved: false, cap: 0, cornerGap: 0, rootDeficit: 0 };
  const direction: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    { x: u.x / scale, y: u.y / scale, z: u.z / scale },
    { x: v.x / scale, y: v.y / scale, z: v.z / scale },
  );
  const measured: IAutoMovieProjectionIntervals = measureProjectionIntervals(
    vertices,
    direction,
    support[0],
  );
  if (measured.normUpper === 0)
    return { proved: false, cap: 0, cornerGap: 0, rootDeficit: 0 };
  // Intervals follow `vertices`: three support corners, the root, two corners.
  const slab: [number, number][] = measured.intervals;
  const top: number = Math.max(slab[0]![1], slab[1]![1], slab[2]![1]);
  const deficit: number = Math.max(0, adjacentFloat64(top - slab[3]![0], true));
  const gap: number = adjacentFloat64(Math.min(slab[4]![0], slab[5]![0]) - top, false);
  if (gap <= 0)
    return { proved: false, cap: 0, cornerGap: gap, rootDeficit: deficit };
  const fraction: number = Math.min(
    1,
    adjacentFloat64(deficit / adjacentFloat64(deficit + gap, false), true),
  );
  let length: number = 0;
  for (const corner of [fan[1]!, fan[2]!]) {
    let l1: number = 0;
    for (const axis of ["x", "y", "z"] as const) {
      const difference: number = corner[axis] - fan[0]![axis];
      l1 = adjacentFloat64(
        l1 +
          Math.max(
            Math.abs(adjacentFloat64(difference, false)),
            Math.abs(adjacentFloat64(difference, true)),
          ),
        true,
      );
    }
    length = Math.max(length, l1);
  }
  return {
    proved: true,
    cap: adjacentFloat64(length * fraction, true),
    cornerGap: gap,
    rootDeficit: deficit,
  };
}
