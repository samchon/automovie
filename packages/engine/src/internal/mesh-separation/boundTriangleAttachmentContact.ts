import type {
  IAutoMovieProjectionIntervals,
  IAutoMovieTriangleAttachmentContactBound,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { measureProjectionIntervals } from "./measureProjectionIntervals";

/**
 * Bound contact with one support triangle in metres.
 *
 * The anchored fan starts with its root, followed by the two corners. A collapsed
 * support or a nonpositive corner gap leaves the proof unresolved.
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
  if (AutoMovieEngineMath.overflowsBinary64(scale))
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
  const deficit: number = Math.max(
    0,
    AutoMovieEngineMath.adjacentFloat64(top - slab[3]![0], true),
  );
  const gap: number = AutoMovieEngineMath.adjacentFloat64(
    Math.min(slab[4]![0], slab[5]![0]) - top,
    false,
  );
  if (gap <= 0)
    return { proved: false, cap: 0, cornerGap: gap, rootDeficit: deficit };
  const fraction: number = Math.min(
    1,
    AutoMovieEngineMath.adjacentFloat64(
      deficit / AutoMovieEngineMath.adjacentFloat64(deficit + gap, false),
      true,
    ),
  );
  let length: number = 0;
  for (const corner of [fan[1]!, fan[2]!]) {
    let l1: number = 0;
    for (const axis of ["x", "y", "z"] as const) {
      const difference: number = corner[axis] - fan[0]![axis];
      l1 = AutoMovieEngineMath.adjacentFloat64(
        l1 +
          Math.max(
            Math.abs(AutoMovieEngineMath.adjacentFloat64(difference, false)),
            Math.abs(AutoMovieEngineMath.adjacentFloat64(difference, true)),
          ),
        true,
      );
    }
    length = Math.max(length, l1);
  }
  return {
    proved: true,
    cap: AutoMovieEngineMath.adjacentFloat64(length * fraction, true),
    cornerGap: gap,
    rootDeficit: deficit,
  };
}
