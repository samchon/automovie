import assert from "node:assert/strict";
import type {
  IAutoMovieJointPose,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieMotionSample,
  IAutoMovieTransform,
} from "@automovie/interface";

/** The sparse joints of keys 0, 1 and 2, each bone only where authored and head repeated. */
export const SPARSE_KEY_JOINTS: readonly IAutoMovieJointPose[][] = [
  [joint("head", 10), joint("leftHand", null, 20), joint("head", 30)],
  [joint("rightHand", 40), joint("head", 50), joint("leftHand", null, -4), joint("head", 10)],
  [joint("spine", 10), joint("leftHand", null, 12), joint("rightHand", 80)],
];

/**
 * Build a two-second linear clip over the sparse keys whose joint getters count
 * their reads into `reads`. Key 1 carries a happy expression; key 0 has no root.
 */
export function createSparseKeyMotion(reads: number[]): IAutoMovieMotion {
  return {
    id: "sparse",
    skeleton: "rig",
    loop: "none",
    duration: 2,
    keyframes: SPARSE_KEY_JOINTS.map((joints: IAutoMovieJointPose[], time: number): IAutoMovieKeyframe => ({
      time,
      bezier: null,
      easing: "linear",
      expression: time === 1 ? { preset: "happy", intensity: 1, blendshapes: null } : null,
      pose: {
        skeleton: "rig",
        root: time === 0 ? null : root(4 * time, 2 * time),
        get joints(): IAutoMovieJointPose[] {
          reads[time]! += 1;
          return joints;
        },
      },
    })),
  };
}

/**
 * Assert that a prepared reader indexes each participating key's joints once
 * at preparation, answers interior and held seeks from those indexes in any
 * order, and returns the authored arrays and roots at the keys. With
 * `expression`, also check the interpolated and borrowed expressions.
 */
export function assertSparseKeyIndexes(prepare: (motion: IAutoMovieMotion) => (t: number) => IAutoMovieMotionSample, expression: boolean): void {
  const reads: number[] = [0, 0, 0];
  const motion: IAutoMovieMotion = createSparseKeyMotion(reads);
  const read = prepare(motion);
  const prepared: number[] = reads.slice();
  // A step inside the outgoing interval blends at zero. At the key itself the
  // authored sparse pose owns the sample, including duplicates.
  const step: IAutoMovieMotion = createSparseKeyMotion([0, 0, 0]);
  step.keyframes[1]!.easing = "step";
  const held = prepare(step);
  const cases: readonly (readonly [number, readonly IAutoMovieJointPose[], number, number, number])[] = [
    [0.5, [joint("head", 20), joint("leftHand", null, 8), joint("rightHand", 20)], 2, 1.5, 0.5],
    [1.25, [joint("rightHand", 40), joint("head", 10), joint("leftHand", null, -4), joint("spine", 0)], 4, 2, 1],
    [1.5, [joint("rightHand", 60), joint("head", 5), joint("leftHand", null, 4), joint("spine", 5)], 6, 3, 0.5],
  ];
  for (const i of [2, 0, 1, 0, 2]) {
    const [time, joints, x, scale, intensity] = cases[i]!;
    const result: IAutoMovieMotionSample = i === 1 ? held(time) : read(time);
    assert.equal(result.pose.skeleton, "rig");
    // The half and zero blends here have exact binary representations.
    // Exact values, with -0 and 0 alike, as an exact numeric comparison reads them.
    const exact = (value: number | null): number | null => (value === null ? null : value + 0);
    const angles = (pose: IAutoMovieJointPose) => [pose.bone, exact(pose.flexion), exact(pose.abduction), exact(pose.twist)];
    const frame = (transform: IAutoMovieTransform | null): number[] =>
      transform === null ? [] : [transform.translation, transform.rotation, transform.scale].flatMap((part: object): number[] => Object.values(part).map((value: number): number => value + 0));
    assert.deepEqual(result.pose.joints.map(angles), joints.map(angles), `joints at ${time}`);
    assert.deepEqual(frame(result.pose.root), frame(root(x, scale)), `root at ${time}`);
    if (expression) assert.deepEqual([result.expression!.preset, result.expression!.intensity + 0, result.expression!.blendshapes], ["happy", intensity, null]);
    const middle: IAutoMovieMotionSample = read(1);
    assert.equal(middle.pose.skeleton, "rig");
    assert.equal(middle.pose.joints, SPARSE_KEY_JOINTS[1]);
    assert.equal(middle.pose.root, motion.keyframes[1]!.pose.root);
    if (expression) assert.equal(middle.expression, motion.keyframes[1]!.expression);
  }
  assert.deepEqual(reads, prepared, "interior seeks only use the prepared indexes");
  const first: IAutoMovieMotionSample = read(0);
  const last: IAutoMovieMotionSample = read(2);
  assert.equal(first.pose.joints, SPARSE_KEY_JOINTS[0]);
  assert.equal(last.pose.joints, SPARSE_KEY_JOINTS[2]);
  assert.equal(first.pose.root, null);
  assert.equal(last.pose.root, motion.keyframes[2]!.pose.root);
  assert.deepEqual(reads, prepared, "endpoints reuse the same joint arrays");
  assert.deepEqual(prepared, [1, 1, 1], "each participating key contributes one joint array");
}

function joint(bone: IAutoMovieJointPose["bone"], flexion: number | null, abduction: number | null = null): IAutoMovieJointPose {
  return { bone, flexion, abduction, twist: null };
}

function root(x: number, scale: number): IAutoMovieTransform {
  return {
    translation: { x, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: scale, y: scale, z: scale },
  };
}
