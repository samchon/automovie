import type {
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  IBuiltSpaceSliceSegment,
} from "../built-space-slice/IBuiltSpaceSliceSegment";
import type { IInterval } from "../built-space-slice/IInterval";
import {
  builtSpaceSliceBoundary,
} from "../built-space-slice/builtSpaceSliceBoundary";
import {
  builtSpaceContainsPoint,
} from "../built-space-volume/builtSpaceContainsPoint";
import { BOUNDARY_CLEARANCE_METERS } from "./BOUNDARY_CLEARANCE_METERS";
import type { IObservationEyeProps } from "./IObservationEyeProps";
import { OBSTACLE_CLEARANCE_METERS } from "./OBSTACLE_CLEARANCE_METERS";
import { capsule } from "./capsule";
import { crossing } from "./crossing";
import { roundedBox } from "./roundedBox";

/**
 * Find the placeable eye nearest `from` on the level segment from `from` toward
 * `to`, no further than `reach` of the way, or null when none is.
 *
 * An eye is placeable when it lies in the space's stated volume, at least
 * BOUNDARY_CLEARANCE_METERS in plan from the volume's
 * section boundary at the eye's height, and at least
 * OBSTACLE_CLEARANCE_METERS in plan from every obstacle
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
 * @param props The space, obstacles, level path and reach.
 * @returns The eye in world metres at `from`'s height, or null.
 */
export function observationEye(
  props: IObservationEyeProps,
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
        x: Math.min(from.x, end.x) - BOUNDARY_CLEARANCE_METERS,
        y: height,
        z: Math.min(from.z, end.z) - BOUNDARY_CLEARANCE_METERS,
      },
      max: {
        x: Math.max(from.x, end.x) + BOUNDARY_CLEARANCE_METERS,
        y: height,
        z: Math.max(from.z, end.z) + BOUNDARY_CLEARANCE_METERS,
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
    if (builtSpaceContainsPoint(props.space, from))
      spans.push({ lo: 0, hi: 0 });
  } else
    for (let index: number = 0; index + 1 < cuts.length; ++index) {
      const lo: number = cuts[index]!;
      const hi: number = cuts[index + 1]!;
      if (hi > lo && builtSpaceContainsPoint(props.space, at((lo + hi) / 2)))
        spans.push({ lo, hi });
    }

  // The open intervals too near the boundary or an obstacle.
  const blocked: IInterval[] = [
    ...boundary.map(
      (segment: IBuiltSpaceSliceSegment): IInterval | null =>
        capsule(from, direction, segment.from, segment.to, BOUNDARY_CLEARANCE_METERS),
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
          OBSTACLE_CLEARANCE_METERS,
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
