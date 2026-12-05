import type {
  AutoMoviePathGround,
  IAutoMovieFollowPathMotion,
  IAutoMovieKeyframe,
  IAutoMoviePathFrame,
  IAutoMoviePathLocomotion,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../../../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { MOTION_ROOT_IDENTITY_ROTATION } from "./MOTION_ROOT_IDENTITY_ROTATION";
import { MOTION_ROOT_IDENTITY_SCALE } from "./MOTION_ROOT_IDENTITY_SCALE";
import { MOTION_ROOT_WORLD_UP } from "./MOTION_ROOT_WORLD_UP";

/** Bake an admitted polyline and its corner turns onto the clip's root. */
export function prepareFollowPathMotion(
  props: IAutoMovieFollowPathMotion.IProps,
): IAutoMoviePathLocomotion {
  const turnWindow: number = props.turnWindow ?? DEFAULT_TURN_WINDOW;
  if (props.speed <= 0) throw new Error("path speed must be positive");
  if (props.gait.duration <= 0)
    throw new Error("path gait duration must be positive");
  if (turnWindow < 0)
    throw new Error("path turn window must be non-negative");

  const segments: ISegment[] = buildSegments(props.waypoints);
  const last: ISegment = segments[segments.length - 1]!;
  const length: number = last.from + last.length;
  const cycles: number = Math.max(
    1,
    Math.round(length / (props.speed * props.gait.duration)),
  );
  const duration: number = cycles * props.gait.duration;
  if (duration <= 0) throw new Error("path duration must be positive");
  // Detects arithmetic overflow of the baked cycle count, not an invalid input.
  if (duration === Infinity)
    throw new Error("path duration overflows binary64");
  const speed: number = length / duration;
  const locate: (s: number) => number = prepareSegmentIndex(segments);
  const yaws: readonly ((s: number) => number)[] = prepareYaws(
    segments,
    cornerHalfWindows(segments, turnWindow),
  );
  const groundHeight: (x: number, z: number) => number = prepareGroundHeight(
    props.ground,
  );
  const yawRotation: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(MOTION_ROOT_WORLD_UP);

  const keyframes: IAutoMovieKeyframe[] = [];
  const frames: IAutoMoviePathFrame[] = [];
  for (let c: number = 0; c < cycles; ++c)
    for (const k of props.gait.keyframes) {
      // drop the duplicate seam keyframe (a later cycle's time:0) so times stay
      // strictly increasing: the prior cycle's final frame covers the pose,
      // but the seam carries the incoming cycle's first-segment easing (#1012)
      if (c > 0 && k.time === 0) {
        const seam: IAutoMovieKeyframe = keyframes[keyframes.length - 1]!;
        keyframes[keyframes.length - 1] = {
          ...seam,
          easing: k.easing,
          bezier: k.bezier,
        };
        continue;
      }
      const time: number = c * props.gait.duration + k.time;
      const s: number = Math.min(length, speed * time);
      const index: number = locate(s);
      const seg: ISegment = segments[index]!;
      const x: number = seg.x + seg.dirX * (s - seg.from);
      const z: number = seg.z + seg.dirZ * (s - seg.from);
      const y: number = groundHeight(x, z);
      const yawDeg: number = yaws[index]!(s);
      const facing: IAutoMovieQuaternion = yawRotation(yawDeg);
      const baseRoot: IAutoMovieKeyframe["pose"]["root"] = k.pose.root;
      frames.push({
        time,
        position: { x, y, z },
        yawDeg,
        tangent: {
          x: Math.sin(yawDeg * DEG2RAD),
          y: 0,
          z: Math.cos(yawDeg * DEG2RAD),
        },
      });
      // The gait's own root (a bob or sway) is model-frame data; rotate it by
      // the path facing before adding the world path position (#1012).
      const baseTranslation: IAutoMovieVector3 | undefined =
        baseRoot === null
          ? undefined
          : AutoMovieEngineQuaternion.rotateVector(
              facing,
              baseRoot.translation,
            );
      keyframes.push({
        ...k,
        time,
        pose: {
          ...k.pose,
          root: {
            translation: {
              x: (baseTranslation?.x ?? 0) + x,
              y: (baseTranslation?.y ?? 0) + y,
              z: (baseTranslation?.z ?? 0) + z,
            },
            rotation: AutoMovieEngineQuaternion.multiply(
              facing,
              baseRoot?.rotation ?? MOTION_ROOT_IDENTITY_ROTATION,
            ),
            scale: baseRoot?.scale ?? { ...MOTION_ROOT_IDENTITY_SCALE },
          },
        },
      });
    }

  return {
    motion: {
      id: props.id,
      skeleton: props.gait.skeleton,
      duration,
      loop: "none",
      keyframes,
      // The path bake repeats the gait cycle continuously (phase never resets
      // across corners), so the composite's stride clock is the gait's own.
      gaitCycle: props.gait.gaitCycle ?? {
        period: props.gait.duration,
        phaseAt: 0,
      },
    },
    frames,
    length,
    speed,
    cycles,
  };
}

const RAD2DEG: number = 180 / Math.PI;

const DEG2RAD: number = Math.PI / 180;

const MIN_SEGMENT: number = 1e-9;

const DEFAULT_TURN_WINDOW: number = 0.5;

/**
 * One straight XZ stretch of the polyline, arc-length addressed.
 */
interface ISegment {
  /**
   * Start of the stretch on the ground plan.
   */
  x: number;
  z: number;

  /**
   * Unit XZ direction.
   */
  dirX: number;
  dirZ: number;

  /**
   * Facing of this stretch, degrees about +Y.
   */
  yawDeg: number;

  /**
   * Stretch length, meters.
   */
  length: number;

  /**
   * Cumulative arc length at the stretch start.
   */
  from: number;
}

/**
 * Validate the waypoints and cut them into arc-length-addressed stretches.
 */
function buildSegments(waypoints: readonly IAutoMovieVector3[]): ISegment[] {
  if (waypoints.length < 2)
    throw new Error("path needs at least two waypoints");
  const segments: ISegment[] = [];
  let from: number = 0;
  for (let i: number = 0; i + 1 < waypoints.length; ++i) {
    const dx: number = waypoints[i + 1]!.x - waypoints[i]!.x;
    const dz: number = waypoints[i + 1]!.z - waypoints[i]!.z;
    const stretch: number = Math.hypot(dx, dz);
    if (stretch <= MIN_SEGMENT)
      throw new Error(`path waypoints ${i} and ${i + 1} coincide in XZ`);
    const end: number = from + stretch;
    if (end <= from)
      throw new Error(`path stretch ${i} must advance the arc length`);
    segments.push({
      x: waypoints[i]!.x,
      z: waypoints[i]!.z,
      dirX: dx / stretch,
      dirZ: dz / stretch,
      yawDeg: Math.atan2(dx, dz) * RAD2DEG,
      length: stretch,
      from,
    });
    from = end;
  }
  return segments;
}

/**
 * Half-width of the yaw blend at each corner (indexed by the segment the corner
 * starts): capped so adjacent corners' windows never overlap past a stretch
 * midpoint. Index 0 (the path start) has no corner.
 */
function cornerHalfWindows(
  segments: readonly ISegment[],
  turnWindow: number,
): number[] {
  const halves: number[] = [0];
  for (let i: number = 1; i < segments.length; ++i)
    halves.push(
      Math.min(
        turnWindow / 2,
        segments[i - 1]!.length / 2,
        segments[i]!.length / 2,
      ),
    );
  return halves;
}

/**
 * A reader of the stretch containing arc length `s`; boundaries go to the
 * earlier one.
 */
function prepareSegmentIndex(
  segments: readonly ISegment[],
): (s: number) => number {
  const last: ISegment = segments[segments.length - 1]!;
  const length: number = last.from + last.length;
  const locate: (s: number) => number =
    AutoMovieEngineKeyframeSearch.prepareSegment(
      segments.length + 1,
      (index: number): number =>
        index === 0
          ? 0
          : segments[index - 1]!.from + segments[index - 1]!.length,
      "previous",
    );
  return (s: number): number =>
    s <= 0 ? 0 : s >= length ? segments.length - 1 : locate(s);
}

/**
 * Each stretch's reader of the facing at arc length `s`, linearly blended inside
 * a corner window.
 */
function prepareYaws(
  segments: readonly ISegment[],
  halfWindows: readonly number[],
): readonly ((s: number) => number)[] {
  const corners: readonly (ICorner | undefined)[] = segments.map(
    (seg: ISegment, k: number): ICorner | undefined => {
      const half: number = halfWindows[k]!;
      if (k === 0 || half <= 0) return undefined;
      const before: ISegment = segments[k - 1]!;
      return {
        half,
        blend: prepareBlendYaw(before.yawDeg, seg.yawDeg),
      };
    },
  );
  return segments.map((seg: ISegment, k: number): ((s: number) => number) => {
    const entry: ICorner | undefined = corners[k];
    const exit: ICorner | undefined = corners[k + 1];
    const end: number = seg.from + seg.length;
    return (s: number): number =>
      exit !== undefined && s >= end - exit.half
        ? exit.blend((s - (end - exit.half)) / (2 * exit.half))
        : entry !== undefined && s < seg.from + entry.half
          ? entry.blend((s - (seg.from - entry.half)) / (2 * entry.half))
          : seg.yawDeg;
  });
}

/**
 * A corner's half window and its facing by the window's ratio.
 */
interface ICorner {
  half: number;
  blend: (u: number) => number;
}

/**
 * Blend from `a` toward `b` (degrees) along the shortest angular arc.
 */
function prepareBlendYaw(a: number, b: number): (u: number) => number {
  const arc: number = ((((b - a) % 360) + 540) % 360) - 180;
  return (u: number): number => a + arc * u;
}

/**
 * A reader of the ground height at a plan point: scalar plane, callback, or
 * flat 0.
 */
function prepareGroundHeight(
  ground: AutoMoviePathGround | undefined,
): (x: number, z: number) => number {
  if (ground === undefined) return (): number => 0;
  if (typeof ground === "number") return (): number => ground;
  return ground;
}
