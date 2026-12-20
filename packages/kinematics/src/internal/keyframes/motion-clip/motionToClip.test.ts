import assert from "node:assert/strict";
import { qclose, vclose } from "@automovie/config";
import { AutoMovieGeometryKinematicsOperations as K, AutoMovieGeometryKeyframesOperations as Keys, AutoMovieGeometryQuaternion as Q, AutoMovieGeometryMatrix4 as Matrix } from "@automovie/geometry";
import type { IAutoMovieClip, IAutoMovieJointPose, IAutoMovieKeyframe, IAutoMovieMotion, IAutoMovieMotionKeyTolerance, IAutoMoviePose, IAutoMovieQuaternion, IAutoMovieSceneDisplay, IAutoMovieSkeleton, IAutoMovieTrack, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieKinematicsScene } from "../../../resolve/AutoMovieKinematicsScene";
import { preparePlayback } from "../../rig/preparePlayback";
import { bindScene } from "../../scene-graph/resolve/bindScene";
import { sceneToNodes } from "../../scene-graph/resolve/sceneToNodes";
import { createSkeleton } from "../../test/archetypes/createSkeleton";
import { createModel } from "../../test/engine/createModel";
import { IDENTITY_TRANSFORM } from "../../test/engine/IDENTITY_TRANSFORM";
import { joint } from "../../test/engine/joint";
import { keyframe } from "../../test/engine/keyframe";
import { makeMotion } from "../../test/engine/makeMotion";
import { makePose } from "../../test/engine/makePose";
import { prepareWindowSampleTimes } from "../motion-sampling/prepareWindowSampleTimes";
import { motionToClip } from "./motionToClip";

function sample(source: IAutoMovieMotion) {
  const playback = preparePlayback(source);
  assert.ok(playback.success);
  const { read } = playback.value;
  return (time: number) => {
    const result = read(time);
    assert.ok(result.success);
    return result.value;
  };
}

/** Rounding of the test's own angle and distance arithmetic. */
const ROUNDING: number = 1e-9;

/** Hips at 1 m with a spine 0.5 m above. */
const SKELETON: IAutoMovieSkeleton = {
  id: "rig",
  bones: [
    {
      bone: "hips",
      parent: null,
      rest: {
        translation: { x: 0, y: 1, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      constraint: null,
    },
    {
      bone: "spine",
      parent: "hips",
      rest: {
        translation: { x: 0, y: 0.5, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      constraint: null,
    },
  ],
};

/** One keyframe of the spine and the root. */
function key(
  time: number,
  spine: Omit<IAutoMovieJointPose, "bone">,
  root: IAutoMovieVector3,
  easing: IAutoMovieKeyframe["easing"],
): IAutoMovieKeyframe {
  return {
    time,
    pose: {
      skeleton: SKELETON.id,
      root: {
        translation: root,
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      joints: [{ bone: "spine", ...spine }],
    },
    expression: null,
    easing,
    bezier: null,
  };
}

/** A motion from its keyframes. */
function motion(id: string, keyframes: IAutoMovieKeyframe[]): IAutoMovieMotion {
  return { id, skeleton: SKELETON.id, duration: 1, loop: "none", keyframes };
}

/**
 * A spine that swings out about three clinical axes at once and back at
 * constant clinical rates, which is a curved path among rotations, with a
 * branch keyframe at 0.3 s, off the 24 Hz grid, and a root that travels along X
 * and turns through Z there.
 */
const CURVE: IAutoMovieMotion = motion("curve", [
  key(
    0,
    { flexion: 0, abduction: 0, twist: 0 },
    { x: 0, y: 0, z: 0 },
    "linear",
  ),
  key(
    0.3,
    { flexion: 60, abduction: 30, twist: 40 },
    { x: 0.5, y: 0, z: 0.2 },
    "linear",
  ),
  key(
    1,
    { flexion: 0, abduction: 0, twist: 0 },
    { x: 1, y: 0, z: 0 },
    "linear",
  ),
]);

/** A held pose. */
const HOLD: IAutoMovieMotion = motion("hold", [
  key(
    0,
    { flexion: 20, abduction: 5, twist: 0 },
    { x: 0.2, y: 0, z: 0 },
    "linear",
  ),
  key(
    1,
    { flexion: 20, abduction: 5, twist: 0 },
    { x: 0.2, y: 0, z: 0 },
    "linear",
  ),
]);

/** The uniform 24 Hz bake grid of a one-second clip. */
const BAKE: number[] = Array.from({ length: 25 }, (_, i): number => i / 24);

/** The reference grid of a reduced bake of CURVE: the bake grid plus 0.3 s. */
const REFERENCE: number[] = [...BAKE, 0.3].sort(
  (left: number, right: number): number => left - right,
);

/** Bake a motion with an optional bound. */
function bake(
  source: IAutoMovieMotion,
  tolerance?: IAutoMovieMotionKeyTolerance,
): IAutoMovieClip {
  return motionToClip({
    motion: source,
    skeleton: SKELETON,
    ...(tolerance === undefined ? {} : { tolerance }),
  }).clip;
}

/** One track of a baked clip. */
function track(
  clip: IAutoMovieClip,
  node: string,
  path: "rotation" | "translation",
): IAutoMovieTrack {
  return clip.tracks.find(
    (entry: IAutoMovieTrack): boolean =>
      entry.channel.kind === "node" &&
      entry.channel.node === node &&
      entry.channel.path === path,
  )!;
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

/** XYZW numbers as a quaternion. */
function quaternion(values: readonly number[]): IAutoMovieQuaternion {
  return { x: values[0]!, y: values[1]!, z: values[2]!, w: values[3]! };
}

/** Prepare the source spine's local rotation and root at clip seconds. */
function prepareReference(): (time: number) => IReference {
  const samplePose = sample(CURVE);
  const resolvePose = K.prepareResolvePose(
    SKELETON,
    undefined,
    undefined,
    undefined,
    ["spine"],
  );
  return (time: number): IReference => {
    const pose: IAutoMoviePose = samplePose(time).pose;
    return {
      spine: resolvePose(pose)[0]!.localRotation,
      root: pose.root!.translation,
    };
  };
}

interface IReference {
  spine: IAutoMovieQuaternion;
  root: IAutoMovieVector3;
}

/** Whether a reduced CURVE bake plays within its bound at every grid sample. */
function within(
  clip: IAutoMovieClip,
  tolerance: IAutoMovieMotionKeyTolerance,
  reference: (time: number) => IReference,
): boolean {
  const playback = Keys.prepareSampleClip(clip);
  const rootIndex: number = playback.keys.indexOf(
    `node:root:translation`,
  );
  const spineIndex: number = playback.keys.indexOf("node:spine:rotation");
  return REFERENCE.every((time: number): boolean => {
    const expected: IReference = reference(time);
    const channels = playback.sample(time);
    const root: number[] = channels[rootIndex]!.value;
    return (
      degrees(quaternion(channels[spineIndex]!.value), expected.spine) <=
        tolerance.rotation + ROUNDING &&
      Math.hypot(
        root[0]! - expected.root.x,
        root[1]! - expected.root.y,
        root[2]! - expected.root.z,
      ) <=
        tolerance.translation + ROUNDING
    );
  });
}

/** Whether every track keeps the ends and the branch keyframe. */
function branched(clip: IAutoMovieClip): boolean {
  return clip.tracks.every((entry: IAutoMovieTrack): boolean =>
    [0, 0.3, 1].every((time: number): boolean => entry.times.includes(time)),
  );
}

/**
 * The largest angle, degrees, by which an interior grid sample of the spine
 * other than the branch leaves the slerp of its two neighbours: what a test of
 * neighbouring keys alone would compare inside one branch segment.
 */
function neighbourDeviation(reference: (time: number) => IReference): number {
  const spine: IAutoMovieQuaternion[] = REFERENCE.map(
    (time: number): IAutoMovieQuaternion => reference(time).spine,
  );
  let largest: number = 0;
  for (let index: number = 1; index + 1 < REFERENCE.length; ++index) {
    if (REFERENCE[index] === 0.3) continue;
    const left: number = REFERENCE[index - 1]!;
    const u: number =
      (REFERENCE[index]! - left) / (REFERENCE[index + 1]! - left);
    largest = Math.max(
      largest,
      degrees(
        Q.prepareSlerp(
          spine[index - 1]!,
          spine[index + 1]!,
        )(u),
        spine[index]!,
      ),
    );
  }
  return largest;
}

describe("motionToClip", (): void => {
  /**
   * `motionToClip` with a tolerance keeps per track only the bake samples its
   * playback needs to stay within the bound of the clinical source at every grid
   * sample, always with the ends and the motion's keyframe times; without one it
   * bakes every sample as before.
   *
   * Scenarios:
   *
   * 1. Without a tolerance every track keeps the uniform 24 Hz grid and no keyframe
   *    time is added.
   * 2. A held pose under a tolerance keeps only the two end keys.
   * 3. The curved motion under a 1 degree and 1 mm bound keeps the ends and the 0.3
   *    s branch keyframe, fewer keys than the grid, and plays within the bound at
   *    every grid sample.
   * 4. Each interior 24 Hz sample is within that bound of its neighbours' slerp, so
   *    a neighbour test would keep only the branch knots, yet the global
   *    selection keeps more spine keys because the chord between branch knots
   *    leaves the bound.
   * 5. A tighter 0.05 degree and 0.1 mm bound keeps at least as many keys on every
   *    track and holds as well.
   */
  test("`motionToClip` with a tolerance keeps per track only the bake samples its playback needs to stay within the bound of the clinical source at every grid sample, always with the ends and the motion's keyframe times", (): void => {
    const reference = prepareReference();
    const uniform: IAutoMovieClip = bake(CURVE);
    assert.deepEqual(uniform.tracks.map((entry: IAutoMovieTrack): number[] => entry.times), uniform.tracks.map((): number[] => BAKE), "without a tolerance every track keeps the uniform grid");

    const tight: IAutoMovieMotionKeyTolerance = {
      rotation: 1,
      translation: 1e-3,
    };
    const held: IAutoMovieClip = bake(HOLD, tight);
    assert.deepEqual(held.tracks.map((entry: IAutoMovieTrack): number[] => entry.times), held.tracks.map((): number[] => [0, 1]), "a held pose keeps only its ends");

    const reduced: IAutoMovieClip = bake(CURVE, tight);
    assert.ok(branched(reduced), "a curved motion keeps its ends and branch keyframe");
    assert.ok(reduced.tracks.every(
        (entry: IAutoMovieTrack): boolean =>
          entry.times.length < REFERENCE.length,
      ), "a curved motion keeps fewer keys than its grid");
    assert.ok(within(reduced, tight, reference), "a curved motion plays within its bound at every grid sample");
    assert.ok(neighbourDeviation(reference) <= tight.rotation &&
        track(reduced, "spine", "rotation").times.length > 3, "the global bound keeps keys a neighbour test would remove");

    const tighter: IAutoMovieMotionKeyTolerance = {
      rotation: 0.05,
      translation: 1e-4,
    };
    const finer: IAutoMovieClip = bake(CURVE, tighter);
    assert.ok(finer.tracks.every(
        (entry: IAutoMovieTrack, index: number): boolean =>
          entry.times.length >= reduced.tracks[index]!.times.length,
      ) && within(finer, tighter, reference), "a tighter bound keeps at least as many keys and holds");
  });

  /**
   * Per-actor clip prefixes resolve the same displayed bone frames as clinical FK
   * through a shorter clip's final hold.
   *
   * Scenarios:
   *
   * 1. Two performers execute elbow clips of different lengths, sharing one
   *    endpoint-inclusive playback clock.
   * 2. Each placed bone agrees between graph and clinical resolution; the
   *    performers' hips remain distinct.
   */
  test("per-actor clip prefixes resolve the same displayed bone frames as clinical FK through a shorter clip's final hold", (): void => {
    const scene: IAutoMovieSceneDisplay = {
      id: "stage",
      name: null,
      cameras: [],
      lights: [],
      nodes: ["knightA", "knightB"].map((id, i) => ({
        id,
        model: i === 0 ? "stickman" : id,
        transform: { ...IDENTITY_TRANSFORM, translation: { x: 2 * i, y: 0, z: 0 } },
        motion: null,
        pose: null,
      })),
    };
    const skeleton = createSkeleton(),
      model = createModel(skeleton);
    const nodes = sceneToNodes({
      scene: scene,
      models: {
        stickman: { ...model, id: "stickman" },
        knightB: { ...model, id: "knightB" },
      },
    });
    function move(seconds: number): IAutoMovieMotion {
      return makeMotion(
        [
          keyframe(0, makePose([joint("leftLowerArm", { flexion: 0 })])),
          keyframe(seconds, makePose([joint("leftLowerArm", { flexion: 40 })])),
        ],
        seconds,
      );
    }
    const players = [
      ["knightA", move(1)],
      ["knightB", move(2)],
    ] as const;
    const clip: IAutoMovieClip = {
      id: "two-performers",
      name: null,
      duration: 2,
      loop: "none",
      tracks: players.flatMap(
        ([actor, motion]) =>
          motionToClip({
            motion,
            skeleton,
            nodePrefix: actor + "/",
          }).clip.tracks,
      ),
    };
    const times = prepareWindowSampleTimes(0, clip.duration, 24);
    const resolveFrame = bindScene({
      nodes,
      clip,
      limits: [],
    });
    const resolvePose = K.prepareResolvePose(skeleton);
    const readers = players.map(([actor, motion]) => {
      const placement = scene.nodes.find((node) => node.id === actor)!
        .transform;
      return {
        actor,
        sample: sample(motion),
        root: Matrix.compose(
          placement.translation,
          placement.rotation,
          placement.scale,
        ),
      };
    });
    assert.equal(times.at(-1), 2, "endpoint included");
    for (const seconds of times) {
      const world = resolveFrame(seconds).world;
      for (const { actor, sample, root } of readers) {
        for (const joint of resolvePose(sample(seconds).pose)) {
          const actual = world.get(actor + "/" + joint.bone)!;
          const expected = Matrix.multiply(
            root,
            Matrix.compose(
              joint.worldPosition,
              joint.worldRotation,
              {
                x: 1,
                y: 1,
                z: 1,
              },
            ),
          );
          assert.ok(vclose(
              Matrix.position(actual),
              Matrix.position(expected),
              1e-6,
            ) &&
              qclose(
                Matrix.decompose(actual).rotation,
                Matrix.decompose(expected).rotation,
                1e-6,
              ), "bone frame " + actor + "/" + joint.bone);
        }
      }
      assert.ok(!vclose(
          Matrix.position(world.get("knightA/hips")!),
          Matrix.position(world.get("knightB/hips")!),
          1e-6,
        ), "distinct actor prefixes");
    }
  });
});



test("scene baking refuses invalid clocks and tolerances at the public boundary", () => {
  const input = { motion: CURVE, skeleton: SKELETON };
  assert.ok(AutoMovieKinematicsScene.bake(input).success);
  assert.equal(AutoMovieKinematicsScene.bake({ ...input, sampleRate: 0 }).success, false);
  assert.equal(AutoMovieKinematicsScene.bake({ ...input, tolerance: { rotation: -1, translation: 1 } }).success, false);
});
