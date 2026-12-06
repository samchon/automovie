import {
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionClip,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineSequence,
} from "@automovie/engine";
import type {
  IAutoMovieClip,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieMotionKeyTolerance,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
  IAutoMovieTrack,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { importedNodeMotionTestSkeleton as skeleton } from "../../../../tooling/test-runner/src/support/engine/importedNodeMotionTestSkeleton";

/** The hips' rest offset in the fixture rig. */
const HIPS_REST: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/** Rounding of the test's own angle and distance arithmetic. */
const ROUNDING: number = 1e-9;

const SKELETON: IAutoMovieSkeleton = skeleton();

/** A cubic-spline track: per key, in-tangent, value and out-tangent. */
function cubic(
  node: string,
  path: "rotation" | "translation",
  times: number[],
  values: number[],
): IAutoMovieTrack {
  return {
    channel: { kind: "node", node, path },
    times,
    values,
    interpolation: "cubicspline",
  };
}

/**
 * A one-second take with tangents: the spine swings out and back about two
 * axes, and the pelvis travels 2 m along X while bulging along Z.
 */
function curved(): IAutoMovieClip {
  const half: number = Math.SQRT1_2;
  return {
    id: "cubic-take",
    name: null,
    duration: 1,
    loop: "none",
    tracks: [
      cubic(
        "pelvis-node",
        "translation",
        [0, 1],
        [0, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, -2, 2, 1, 0, 0, 0, 0],
      ),
      cubic(
        "pelvis-node",
        "rotation",
        [0, 1],
        [
          0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0,
          0,
        ],
      ),
      cubic(
        "spine-node",
        "rotation",
        [0, 0.5, 1],
        [
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          1,
          2,
          1,
          0,
          0,
          1,
          0,
          0,
          0,
          half,
          0,
          0,
          half,
          -1,
          0,
          0.5,
          0,
          -2,
          -1,
          0,
          0,
          0,
          0,
          0,
          1,
          0,
          0,
          0,
          0,
        ],
      ),
    ],
  };
}

/** The same take held still: constant values and zero tangents. */
function held(): IAutoMovieClip {
  const still: number[] = [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0];
  return {
    ...curved(),
    tracks: [
      cubic("pelvis-node", "rotation", [0, 1], [...still, ...still]),
      cubic(
        "spine-node",
        "rotation",
        [0, 0.5, 1],
        [...still, ...still, ...still],
      ),
    ],
  };
}

/** Lower a cubic take with an optional bound. */
function lower(
  clip: IAutoMovieClip,
  tolerance?: IAutoMovieMotionKeyTolerance,
): IAutoMovieMotion {
  return AutoMovieEngineMotionClip.importedNodeClipToAutoMovieMotion({
    clip,
    sourceSkeleton: SKELETON,
    mapping: [
      { node: "spine-node", bone: "spine" },
      { node: "pelvis-node", bone: "hips" },
    ],
    motionId: "cubic-clinical",
    ...(tolerance === undefined ? {} : { tolerance }),
  });
}

/**
 * The default 120 Hz reference grid over the keys 0, 0.5 and 1, built as the
 * grid is: each key interval from its start at whole steps of 1/120 s.
 */
const GRID: number[] = [
  ...Array.from({ length: 61 }, (_: unknown, i: number): number => i / 120),
  ...Array.from(
    { length: 59 },
    (_: unknown, i: number): number => 0.5 + (i + 1) / 120,
  ),
  1,
];

/**
 * Imported cubic-spline node tracks lower to linearly eased clinical keyframes
 * that keep every source key and add only the keys a stated bound needs against
 * the glTF cubic Hermite source.
 *
 * Scenarios:
 *
 * 1. A curved take under a 0.5 degree and 1 mm bound keeps the keys 0, 0.5 and 1,
 *    adds keyframes between them, eases every keyframe linearly and stays
 *    within the bound at every reference sample.
 * 2. A looser 5 degree and 1 cm bound stays within itself with fewer keyframes,
 *    still keeping the source keys.
 * 3. The default bound, the engine's joint resolution and 0.1 mm, holds at every
 *    reference sample.
 * 4. A held take with zero tangents needs no keyframe beyond its source keys.
 */
export function test_motion_engine_node_clip_cubic_lowering(): void {
  const tight: IAutoMovieMotionKeyTolerance = {
    rotation: 0.5,
    translation: 1e-3,
  };
  const loose: IAutoMovieMotionKeyTolerance = {
    rotation: 5,
    translation: 1e-2,
  };
  const clip: IAutoMovieClip = curved();
  const source = AutoMovieEngineSequence.prepareSampleClip(clip);
  const resolvePose = AutoMovieEngineKinematics.prepareResolvePose(
    SKELETON,
    AutoMovieEngineHumanoidJointAxes,
    AutoMovieEngineHumanoidRestFrame,
    undefined,
    ["spine"],
  );
  const fine: IAutoMovieMotion = lower(clip, tight);
  const coarse: IAutoMovieMotion = lower(clip, loose);
  TestValidator.predicate(
    "a curved take keeps its keys, adds knots and stays within its bound",
    keys(fine) &&
      fine.keyframes.length > 3 &&
      fine.keyframes.every(
        (frame: IAutoMovieKeyframe): boolean => frame.easing === "linear",
      ) &&
      within(source, fine, resolvePose, tight),
  );
  TestValidator.predicate(
    "a looser bound keeps fewer keyframes and still holds",
    keys(coarse) &&
      coarse.keyframes.length < fine.keyframes.length &&
      within(source, coarse, resolvePose, loose),
  );
  TestValidator.predicate(
    "the default bound holds at every reference sample",
    within(source, lower(clip), resolvePose, {
      rotation: 0.01,
      translation: 1e-4,
    }),
  );
  TestValidator.equals(
    "a held take needs only its source keys",
    times(lower(held(), tight)),
    [0, 0.5, 1],
  );
}

/** The shortest angle between two rotations, degrees, accurate near zero. */
function degrees(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
  // a * conjugate(b): its vector part's length and its scalar give the half
  // angle without the cancellation an arccosine of the dot product has.
  const w: number = a.w * b.w + a.x * b.x + a.y * b.y + a.z * b.z;
  const x: number = -a.w * b.x + a.x * b.w - a.y * b.z + a.z * b.y;
  const y: number = -a.w * b.y + a.y * b.w - a.z * b.x + a.x * b.z;
  const z: number = -a.w * b.z + a.z * b.w - a.x * b.y + a.y * b.x;
  return (2 * Math.atan2(Math.hypot(x, y, z), Math.abs(w)) * 180) / Math.PI;
}

/**
 * Whether the lowered motion stays within a bound of the cubic source at every
 * reference sample: the spine's local rotation, rest times articulation,
 * against the glTF cubic Hermite value, and the hips translation against its
 * source less the rest offset.
 */
function within(
  source: AutoMovieEngineSequence.ISampleClip,
  motion: IAutoMovieMotion,
  resolvePose: (pose: IAutoMoviePose) => IAutoMovieResolvedBone[],
  tolerance: IAutoMovieMotionKeyTolerance,
): boolean {
  const samplePose = AutoMovieEngineMotionSampling.prepareSamplePose(motion);
  const spineIndex: number = source.keys.indexOf("node:spine-node:rotation");
  const hipsIndex: number = source.keys.indexOf("node:pelvis-node:translation");
  return GRID.every((time: number): boolean => {
    const pose: IAutoMoviePose = samplePose(time);
    const spine: IAutoMovieResolvedBone = resolvePose(pose)[0]!;
    const sampled = source.sample(time);
    const [x, y, z, w] = sampled[spineIndex]!.value;
    const rotated: boolean =
      degrees(spine.localRotation, { x: x!, y: y!, z: z!, w: w! }) <=
      tolerance.rotation + ROUNDING;
    if (pose.root === null) return false;
    const travel: number[] = sampled[hipsIndex]!.value;
    const at: IAutoMovieVector3 = pose.root.translation;
    return (
      rotated &&
      Math.hypot(
        at.x - (travel[0]! - HIPS_REST.x),
        at.y - (travel[1]! - HIPS_REST.y),
        at.z - (travel[2]! - HIPS_REST.z),
      ) <=
        tolerance.translation + ROUNDING
    );
  });
}

/** The keyframe times of a lowered motion. */
function times(motion: IAutoMovieMotion): number[] {
  return motion.keyframes.map(
    (frame: IAutoMovieKeyframe): number => frame.time,
  );
}

/** Whether a lowered motion keeps every source key time. */
function keys(motion: IAutoMovieMotion): boolean {
  return [0, 0.5, 1].every((key: number): boolean =>
    times(motion).includes(key),
  );
}
