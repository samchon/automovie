import type {
  IAutoMoviePose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineMotionSampling as Sampling } from "../index";

const zero = { x: 0, y: 0, z: 0 };
const identity = { ...zero, w: 1 };
const transform: IAutoMovieRigidTransform = {
  position: zero,
  rotation: identity,
};
const velocity = { ...zero, x: 2 };
const angularVelocity = { ...zero, z: 1 };
const target = { ...transform, position: { ...zero, x: 4 } };
// At one halflife, the displacement from decaying velocity is 1 / ln(2).
const midpoint = 2 + 0.5 / Math.LN2;

describe("AutoMovieEngineMotionSampling", () => {
  test("preserves the cut derivatives and returns the same sample after a rewind", () => {
    const at = Sampling.prepareDeadTransform({
      source: { transform, velocity, angularVelocity, acceleration: zero },
      duration: 2,
      halflife: 1,
    });
    const dt = 1e-6;
    assert.ok(nclose(at(0, target).position.x, 0));
    const after = at(dt, target);
    assert.ok(nclose(after.position.x / dt, 2, 1e-5));
    assert.ok(nclose((2 * after.rotation.z) / dt, 1, 1e-5));
    assert.ok(nclose(at(1, target).position.x, midpoint));
    assert.ok(nclose(at(2, target).position.x, 4));
    assert.ok(nclose(at(1, target).position.x, midpoint));
  });

  test("fades a source-only joint while bringing in the target root", () => {
    const pose: IAutoMoviePose = { skeleton: "rig", root: null, joints: [] };
    const read = Sampling.prepareDeadBlend({
      source: {
        pose: {
          ...pose,
          joints: [{ bone: "head", flexion: 40, abduction: null, twist: null }],
        },
        velocity: {
          linear: velocity,
          angular: angularVelocity,
          joints: [],
          spins: [],
        },
      },
      duration: 2,
      halflife: 1,
    });
    const incoming: IAutoMoviePose = {
      ...pose,
      root: {
        translation: target.position,
        rotation: identity,
        scale: { x: 1, y: 1, z: 1 },
      },
    };
    const middle = read(1, incoming);
    assert.ok(middle.root !== null);
    assert.ok(nclose(middle.root.translation.x, midpoint));
    const joint = middle.joints[0];
    assert.ok(joint?.flexion !== undefined && joint.flexion !== null);
    assert.equal(joint.bone, "head");
    assert.ok(nclose(joint.flexion, 20));
    const end = read(2, incoming);
    assert.ok(end.root !== null && nclose(end.root.translation.x, 4));
  });
});
