import { AutoMovieEngineKinematics, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieJoint, IAutoMovieTransform } from "@automovie/interface";

import { qclose } from "../../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeQuadrupedSkeleton } from "../../animals/AutoMovieArchetypeQuadrupedSkeleton";
import { QuadrupedPoseAngles } from "./QuadrupedPoseAngles";

// Frame decomposition and one rigid joint reconstruction.
const ROUNDING: number = 128 * Number.EPSILON;
const NEUTRAL: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};
const JOINT: IAutoMovieJoint = {
  type: "spherical",
  axes: { flexion: { x: 1, y: 0, z: 0 }, abduction: { x: 0, y: 0, z: 1 }, twist: { x: 0, y: 1, z: 0 } },
  limit: { type: "free" },
};
// A neck on a trunk, the axial frames in the quadruped skeleton's canonical slots.
const RIG: Parameters<typeof QuadrupedPoseAngles>[0] = {
  id: "world neck target",
  bones: [
    { bone: "trunk", parent: null, rest: NEUTRAL, joint: JOINT },
    { bone: "hindquarters", parent: "trunk", rest: NEUTRAL, joint: JOINT },
    { bone: "neck", parent: "trunk", rest: { ...NEUTRAL, translation: { x: 0, y: 1, z: 0 } }, joint: JOINT },
  ],
};
// The body yawed a quarter turn, so the neck's parent carries that yaw.
const ROOT: IAutoMovieTransform = { ...NEUTRAL, rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } };
const NECK: number = AutoMovieArchetypeQuadrupedSkeleton.INDEX.neck;

function neck(frames: readonly (IAutoMovieTransform | undefined)[]): IAutoMovieTransform {
  const frame: IAutoMovieTransform | undefined = frames[NECK];
  assert.ok(frame !== undefined, "the neck is posed");
  return frame;
}

test("aims a carried neck along a world direction at any representable magnitude", (): void => {
  const lower = QuadrupedPoseAngles(RIG, AutoMovieEngineKinematics.prepareArticulatedRig(RIG));
  for (const scale of [1, Number.MAX_VALUE]) {
    const aimed = lower(ROOT, undefined, { neck: { kind: "direction", direction: { x: scale, y: scale, z: 0 } } });
    const facing = AutoMovieEngineQuaternion.rotateVector(neck(aimed.frames).rotation, { x: 0, y: 1, z: 0 });
    assert.ok(vclose(facing, { x: Math.SQRT1_2, y: Math.SQRT1_2, z: 0 }, ROUNDING), `scale ${scale}`);
  }
});

test("cancels the carried yaw for a world rotation goal and refuses a zero direction", (): void => {
  const lower = QuadrupedPoseAngles(RIG, AutoMovieEngineKinematics.prepareArticulatedRig(RIG));
  const aligned = lower(ROOT, undefined, { neck: { kind: "rotation", rotation: NEUTRAL.rotation } });
  assert.ok(qclose(neck(aligned.frames).rotation, NEUTRAL.rotation, ROUNDING));
  assert.throws(() => lower(ROOT, undefined, { neck: { kind: "direction", direction: NEUTRAL.translation } }));
});
