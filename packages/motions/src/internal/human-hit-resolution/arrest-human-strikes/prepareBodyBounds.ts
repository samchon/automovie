import type {
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolveContactEvents,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanFramePerson } from "../../frame-composition/IHumanFramePerson";
import type { IHumanFrameSegment } from "../../frame-composition/IHumanFrameSegment";
import { prepareReadHumanDisplay } from "../../frame-composition/prepareReadHumanDisplay";
import { encloseCurveRange } from "./encloseCurveRange";

const ROOT_CHANNEL: readonly ["root"] = ["root"];

/**
 * Prepare a conservative world AABB reader over `[from, to]` for one person
 * under a fixed stop snapshot, without running full-body FK or limb IK.
 *
 * Instantaneous queries (`from === to`) read only the root channel and pad by
 * the body's rotation-invariant reach (`computeBodyReach`). Interval queries
 * (`from < to`) enclose every overlapping segment's root curve via the
 * Bernstein convex hull (`encloseCurveRange`), returning `undefined` whenever
 * a posture track, live input, root layer, active transition offset, or custom
 * stop callback could move the root beyond that hull (Box2D `4f5245d`,
 * `src/island.c:b2MergeIslands`, MIT; FCL `ae86ecd`,
 * `include/fcl/math/motion/tbv_motion_bound_visitor-inl.h:TBVMotionBoundVisitor::visit`,
 * BSD-3-Clause).
 */
export function prepareBodyBounds(
  person: Pick<
    IAutoMovieMotionHumanSegment.IPerson,
    "performer" | "initial" | "standing" | "ready" | "layers" | "overlays"
  >,
  segments: readonly IAutoMovieMotionHumanSegment[],
  still: (from: number, to: number) => boolean,
  bodyReach: number,
): (
  from: number,
  to: number,
) => IAutoMovieResolveContactEvents.IBounds | undefined {
  const displayPerson: IHumanFramePerson = {
    performer: person.performer,
    initial: person.initial,
    standing: person.standing,
    ready: person.ready,
    segments,
  };
  const transitions: ReadonlyMap<
    IHumanFrameSegment,
    IAutoMovieMotionHumanSegment.ITransition
  > = new Map(
    segments.flatMap(
      (
        segment: IAutoMovieMotionHumanSegment,
      ): [IHumanFrameSegment, IAutoMovieMotionHumanSegment.ITransition][] =>
        segment.transition === undefined
          ? []
          : [[segment, segment.transition]],
    ),
  );
  const rootAt: (t: number) => IAutoMovieVector3 | undefined =
    prepareReadHumanDisplay<IAutoMovieVector3 | undefined>(
      displayPerson,
      (time, segment): IAutoMovieVector3 | undefined => {
        if (segment === undefined) return person.initial.root;
        const transition: IAutoMovieMotionHumanSegment.ITransition | undefined =
          transitions.get(segment);
        if (
          transition !== undefined &&
          transition.offset !== undefined &&
          transition.duration > 0 &&
          time < transition.cut + transition.duration
        )
          return undefined;
        return segment.composed.read(time, ROOT_CHANNEL).posture.root;
      },
    );
  const hasRootLayer: boolean =
    person.layers.some(({ part }): boolean =>
      part.tracks.some(
        (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
          track.type === "root" || track.type === "posture",
      ),
    ) ||
    person.overlays.some(({ motion }): boolean =>
      motion.tracks.some(
        (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
          track.type === "root" || track.type === "posture",
      ),
    );

  function padPoint(
    point: IAutoMovieVector3,
  ): IAutoMovieResolveContactEvents.IBounds {
    return {
      min: {
        x: point.x - bodyReach,
        y: point.y - bodyReach,
        z: point.z - bodyReach,
      },
      max: {
        x: point.x + bodyReach,
        y: point.y + bodyReach,
        z: point.z + bodyReach,
      },
    };
  }

  function segmentRootBox(
    segment: IAutoMovieMotionHumanSegment,
    lo: number,
    hi: number,
  ): IAutoMovieResolveContactEvents.IBounds | undefined {
    // A custom posture stop callback on this segment could change root motion
    // upon a future stop at or after `from`.
    if (
      segment.motion.tracks.some(
        (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
          track.type === "posture" && track.stop !== undefined,
      )
    )
      return undefined;
    const transition: IAutoMovieMotionHumanSegment.ITransition | undefined =
      segment.transition;
    if (
      transition !== undefined &&
      transition.offset !== undefined &&
      transition.duration > 0 &&
      lo < transition.cut + transition.duration
    )
      return undefined;
    const tracks: readonly IAutoMovieMotionHumanPreparedTrack[] =
      segment.composed.motion.tracks;
    let base: IAutoMovieResolveContactEvents.IBounds | undefined;
    let addMinX: number = 0;
    let addMinY: number = 0;
    let addMinZ: number = 0;
    let addMaxX: number = 0;
    let addMaxY: number = 0;
    let addMaxZ: number = 0;
    for (const track of tracks) {
      if (track.type === "posture") return undefined;
      if (track.type !== "root") continue;
      const rootTrack: IAutoMovieMotionHumanPreparedRoot = track;
      if (
        rootTrack.input !== undefined ||
        rootTrack.weight !== undefined ||
        rootTrack.mask !== undefined ||
        rootTrack.start > lo ||
        rootTrack.end < hi
      )
        return undefined;
      const box: IAutoMovieResolveContactEvents.IBounds | undefined =
        encloseCurveRange(rootTrack.position, lo, hi);
      if (box === undefined) return undefined;
      if (rootTrack.blend === "add") {
        addMinX += box.min.x;
        addMinY += box.min.y;
        addMinZ += box.min.z;
        addMaxX += box.max.x;
        addMaxY += box.max.y;
        addMaxZ += box.max.z;
      } else {
        base = box;
        addMinX = 0;
        addMinY = 0;
        addMinZ = 0;
        addMaxX = 0;
        addMaxY = 0;
        addMaxZ = 0;
      }
    }
    if (base === undefined) {
      const point: IAutoMovieVector3 | undefined = rootAt(lo);
      if (point === undefined) return undefined;
      return {
        min: {
          x: point.x + addMinX,
          y: point.y + addMinY,
          z: point.z + addMinZ,
        },
        max: {
          x: point.x + addMaxX,
          y: point.y + addMaxY,
          z: point.z + addMaxZ,
        },
      };
    }
    return {
      min: {
        x: base.min.x + addMinX,
        y: base.min.y + addMinY,
        z: base.min.z + addMinZ,
      },
      max: {
        x: base.max.x + addMaxX,
        y: base.max.y + addMaxY,
        z: base.max.z + addMaxZ,
      },
    };
  }

  return (
    from: number,
    to: number,
  ): IAutoMovieResolveContactEvents.IBounds | undefined => {
    if (hasRootLayer) return undefined;
    if (from === to) {
      const point: IAutoMovieVector3 | undefined = rootAt(from);
      return point === undefined ? undefined : padPoint(point);
    }
    if (still(from, to)) {
      const point: IAutoMovieVector3 | undefined = rootAt(from);
      return point === undefined ? undefined : padPoint(point);
    }
    let minX: number = Infinity;
    let minY: number = Infinity;
    let minZ: number = Infinity;
    let maxX: number = -Infinity;
    let maxY: number = -Infinity;
    let maxZ: number = -Infinity;

    function includePoint(point: IAutoMovieVector3): void {
      if (point.x < minX) minX = point.x;
      if (point.x > maxX) maxX = point.x;
      if (point.y < minY) minY = point.y;
      if (point.y > maxY) maxY = point.y;
      if (point.z < minZ) minZ = point.z;
      if (point.z > maxZ) maxZ = point.z;
    }

    function includeBox(box: IAutoMovieResolveContactEvents.IBounds): void {
      if (box.min.x < minX) minX = box.min.x;
      if (box.max.x > maxX) maxX = box.max.x;
      if (box.min.y < minY) minY = box.min.y;
      if (box.max.y > maxY) maxY = box.max.y;
      if (box.min.z < minZ) minZ = box.min.z;
      if (box.max.z > maxZ) maxZ = box.max.z;
    }

    if (segments.length === 0) return padPoint(person.initial.root);
    if (from < segments[0]!.entryTime) includePoint(person.initial.root);
    for (const segment of segments) {
      if (segment.end < from || segment.entryTime > to) continue;
      const lo: number = Math.max(from, segment.entryTime);
      const hi: number = Math.min(to, segment.end);
      const box: IAutoMovieResolveContactEvents.IBounds | undefined =
        segmentRootBox(segment, lo, hi);
      if (box === undefined) return undefined;
      includeBox(box);
    }
    const lastEnd: number = segments[segments.length - 1]!.end;
    if (to > lastEnd) {
      const tail: IAutoMovieVector3 | undefined = rootAt(lastEnd);
      if (tail === undefined) return undefined;
      includePoint(tail);
    }
    if (minX > maxX) return undefined;
    return {
      min: {
        x: minX - bodyReach,
        y: minY - bodyReach,
        z: minZ - bodyReach,
      },
      max: {
        x: maxX + bodyReach,
        y: maxY + bodyReach,
        z: maxZ + bodyReach,
      },
    };
  };
}
