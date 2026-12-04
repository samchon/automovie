import {
  IAutoMovieBuiltSpace,
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineBuiltEnvironment } from "../AutoMovieEngineBuiltEnvironment";
import { ObservationGeometry } from "./ObservationGeometry";
import type { IBuiltSpaceSliceSegment } from "../../internal/built-space-slice/IBuiltSpaceSliceSegment";
import { builtSpaceSliceBoundary } from "../../internal/built-space-slice/builtSpaceSliceBoundary";

/*
 * The placeable eye nearest `from` on the level segment from `from` toward
 * `to`, no further than `reach` of the way, or null when none is.
 *
 * An eye is placeable when it lies in the space's stated volume, at least
 * ObservationGeometry.BoundaryClearanceMeters in plan from the volume's
 * section boundary at the eye's height, and at least
 * ObservationGeometry.ObstacleClearanceMeters in plan from every obstacle
 * standing through that height (bottom at or below the eye, top at or above
 * it). Both clearances follow Pascal Editor's interior eye (`pascalorg/editor`
 * at `d1a23f1`, MIT License, Copyright (c) 2026 Pascal Group Inc.,
 * `packages/core/src/agent-operations/scene-view.ts#L1126-L1136`), which stands
 * 0.25 m clear of the room outline and 0.3 m clear of a tall piece, and walks
 * at most 0.8 of the way from a corner to the room's middle.
 *
 * The answer is closed-form, not sampled. Along the segment, containment
 * changes only where the segment crosses the section boundary, so the
 * crossings cut it into spans that builtSpaceContainsPoint judges at their
 * middles. The points nearer than a clearance to a boundary segment or to an
 * obstacle's plan rectangle form one open interval each, the segment's
 * intersection with that shape's rounded expansion. The eye is the least
 * parameter of the contained spans outside every such interval, so it stands
 * exactly at a clearance where something is near. `from` and `to` are expected
 * at one height; the segment is read in plan at `from`'s. A `reach` of zero
 * judges `from` alone.
 * Parameter props: The space, obstacles, segment and reach.
 * Returns: The eye in world metres at `from`'s height, or null.
 */
export function observationEye(
  props: observationEye.IProps,
): IAutoMovieVector3 | null {
  const { from, to, reach } = props;
  const height: number = from.y;
  const direction: IAutoMovieVector3 = {
    x: to.x - from.x,
    y: 0,
    z: to.z - from.z,
  };
  function at(t: number): IAutoMovieVector3 {
    return {
      x: from.x + t * direction.x,
      y: height,
      z: from.z + t * direction.z,
    };
  }
  const end: IAutoMovieVector3 = at(reach);
  const boundary: IBuiltSpaceSliceSegment[] = builtSpaceSliceBoundary(
    props.space,
    height,
    {
      min: {
        x: Math.min(from.x, end.x) - ObservationGeometry.BoundaryClearanceMeters,
        y: height,
        z: Math.min(from.z, end.z) - ObservationGeometry.BoundaryClearanceMeters,
      },
      max: {
        x: Math.max(from.x, end.x) + ObservationGeometry.BoundaryClearanceMeters,
        y: height,
        z: Math.max(from.z, end.z) + ObservationGeometry.BoundaryClearanceMeters,
      },
    },
  );

  // The contained spans between consecutive boundary crossings.
  const cuts: number[] = [
    0,
    reach,
    ...boundary.flatMap(
      (segment: IBuiltSpaceSliceSegment): number[] => {
        const t: number | null = crossing(from, direction, segment);
        return t !== null && t > 0 && t < reach ? [t] : [];
      },
    ),
  ].sort((left: number, right: number): number => left - right);
  const spans: IInterval[] = [];
  if (reach === 0) {
    if (AutoMovieEngineBuiltEnvironment.spaceContainsPoint(props.space, from))
      spans.push({ lo: 0, hi: 0 });
  } else
    for (let index: number = 0; index + 1 < cuts.length; ++index) {
      const lo: number = cuts[index]!;
      const hi: number = cuts[index + 1]!;
      if (hi > lo && AutoMovieEngineBuiltEnvironment.spaceContainsPoint(props.space, at((lo + hi) / 2)))
        spans.push({ lo, hi });
    }

  // The open intervals too near the boundary or an obstacle.
  const blocked: IInterval[] = [
    ...boundary.map(
      (segment: IBuiltSpaceSliceSegment): IInterval | null =>
        capsule(from, direction, segment.from, segment.to, ObservationGeometry.BoundaryClearanceMeters),
    ),
    ...(props.obstacles ?? [])
      .filter(
        (box: IAutoMovieSubjectBox): boolean =>
          box.min.y <= height && box.max.y >= height,
      )
      .map((box: IAutoMovieSubjectBox): IInterval | null =>
        roundedBox(
          from,
          direction,
          box,
          ObservationGeometry.ObstacleClearanceMeters,
        ),
      ),
  ].filter(
    (interval: IInterval | null): interval is IInterval => interval !== null,
  );

  for (const span of spans) {
    let t: number = span.lo;
    for (let moved: boolean = true; moved; ) {
      moved = false;
      for (const interval of blocked)
        if (interval.lo < t && t < interval.hi) {
          t = interval.hi;
          moved = true;
        }
    }
    if (t <= span.hi) return at(t);
  }
  return null;
}

/*
 * The inputs observationEye reads.
 */
export namespace observationEye {
  /*
   * The space, obstacles, segment and reach of one eye.
   */
  export interface IProps {
    /*
     * The space the eye must stand in.
     */
    space: IAutoMovieBuiltSpace;

    /*
     * World boxes the eye must stand clear of.
     */
    obstacles?: readonly IAutoMovieSubjectBox[];

    /*
     * Where the walk starts, at the eye's height.
     */
    from: IAutoMovieVector3;

    /*
     * Where the walk is headed, at the same height.
     */
    to: IAutoMovieVector3;

    /*
     * How far of the way toward `to` the eye may stand, from 0 to 1.
     */
    reach: number;
  }
}

/*
 * A parameter interval along the segment.
 */
interface IInterval {
  /*
   * Its least parameter.
   */
  lo: number;

  /*
   * Its greatest parameter.
   */
  hi: number;
}

/*
 * Where the line `from + t direction` crosses a plan segment, or null when it
 * does not or runs along it.
 */
function crossing(
  from: IAutoMovieVector3,
  direction: IAutoMovieVector3,
  segment: IBuiltSpaceSliceSegment,
): number | null {
  const ex: number = segment.to.x - segment.from.x;
  const ez: number = segment.to.z - segment.from.z;
  const denominator: number = direction.x * ez - direction.z * ex;
  if (denominator === 0) return null;
  const rx: number = segment.from.x - from.x;
  const rz: number = segment.from.z - from.z;
  const u: number = (direction.x * rz - direction.z * rx) / denominator;
  if (u < 0 || u > 1) return null;
  return (rx * ez - rz * ex) / denominator;
}

/*
 * The open parameter interval where the line `from + t direction` is nearer
 * than `radius` in plan to the segment from `p` to `q`, or null when it never
 * is. The set is convex, so it is the hull of the parts near either end and
 * the part over the segment's own span.
 */
function capsule(
  from: IAutoMovieVector3,
  direction: IAutoMovieVector3,
  p: IAutoMovieVector3,
  q: IAutoMovieVector3,
  radius: number,
): IInterval | null {
  const parts: (IInterval | null)[] = [
    disc(from, direction, p, radius),
    disc(from, direction, q, radius),
  ];
  const ex: number = q.x - p.x;
  const ez: number = q.z - p.z;
  const square: number = ex * ex + ez * ez;
  if (square > 0) {
    const length: number = Math.sqrt(square);
    const rx: number = from.x - p.x;
    const rz: number = from.z - p.z;
    // Signed distance across the segment's line, and travel along it.
    const across: ILinear = {
      start: (ex * rz - ez * rx) / length,
      rate: (ex * direction.z - ez * direction.x) / length,
    };
    const along: ILinear = {
      start: (ex * rx + ez * rz) / length,
      rate: (ex * direction.x + ez * direction.z) / length,
    };
    parts.push(
      meet(between(across, -radius, radius), between(along, 0, length)),
    );
  }
  return hull(parts);
}

/*
 * The open parameter interval where the line is nearer than `radius` in plan
 * to a box's plan rectangle, or null when it never is: the rectangle itself
 * and the capsules of its four edges.
 */
function roundedBox(
  from: IAutoMovieVector3,
  direction: IAutoMovieVector3,
  box: IAutoMovieSubjectBox,
  radius: number,
): IInterval | null {
  const corners: IAutoMovieVector3[] = [
    { x: box.min.x, y: 0, z: box.min.z },
    { x: box.max.x, y: 0, z: box.min.z },
    { x: box.max.x, y: 0, z: box.max.z },
    { x: box.min.x, y: 0, z: box.max.z },
  ];
  return hull([
    meet(
      between({ start: from.x, rate: direction.x }, box.min.x, box.max.x),
      between({ start: from.z, rate: direction.z }, box.min.z, box.max.z),
    ),
    ...corners.map(
      (corner: IAutoMovieVector3, index: number): IInterval | null =>
        capsule(from, direction, corner, corners[(index + 1) % 4]!, radius),
    ),
  ]);
}

/*
 * A quantity linear in the line's parameter: `start + rate t`.
 */
interface ILinear {
  /*
   * Its value at the line's start.
   */
  start: number;

  /*
   * Its change per unit parameter.
   */
  rate: number;
}

/*
 * The parameters where the line is nearer than `radius` in plan to a point.
 */
function disc(
  from: IAutoMovieVector3,
  direction: IAutoMovieVector3,
  centre: IAutoMovieVector3,
  radius: number,
): IInterval | null {
  const rx: number = from.x - centre.x;
  const rz: number = from.z - centre.z;
  const a: number = direction.x * direction.x + direction.z * direction.z;
  const b: number = 2 * (direction.x * rx + direction.z * rz);
  const c: number = rx * rx + rz * rz - radius * radius;
  if (a === 0) return c < 0 ? { lo: -Infinity, hi: Infinity } : null;
  const discriminant: number = b * b - 4 * a * c;
  if (discriminant <= 0) return null;
  const root: number = Math.sqrt(discriminant);
  return { lo: (-b - root) / (2 * a), hi: (-b + root) / (2 * a) };
}

/*
 * The parameters where a linear quantity lies between two bounds.
 */
function between(value: ILinear, lo: number, hi: number): IInterval | null {
  if (value.rate === 0)
    return value.start >= lo && value.start <= hi
      ? { lo: -Infinity, hi: Infinity }
      : null;
  const first: number = (lo - value.start) / value.rate;
  const second: number = (hi - value.start) / value.rate;
  return { lo: Math.min(first, second), hi: Math.max(first, second) };
}

/*
 * The common part of two intervals, or null when they do not overlap.
 */
function meet(
  left: IInterval | null,
  right: IInterval | null,
): IInterval | null {
  if (left === null || right === null) return null;
  const lo: number = Math.max(left.lo, right.lo);
  const hi: number = Math.min(left.hi, right.hi);
  return lo < hi ? { lo, hi } : null;
}

/*
 * The least interval holding every given one, or null when none is given;
 * exact for the pieces of one convex set.
 */
function hull(parts: readonly (IInterval | null)[]): IInterval | null {
  let hulled: IInterval | null = null;
  for (const part of parts)
    if (part !== null)
      hulled =
        hulled === null
          ? part
          : {
              lo: Math.min(hulled.lo, part.lo),
              hi: Math.max(hulled.hi, part.hi),
            };
  return hulled;
}
