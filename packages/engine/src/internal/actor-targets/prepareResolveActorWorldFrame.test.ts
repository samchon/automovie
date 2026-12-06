import type {
  IAutoMovieActorContext,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareResolveActorWorldFrame } from "./prepareResolveActorWorldFrame";

// An actor staged at (1, 0, 2), facing 90 degrees: its yaw turns +z onto +x.
const CONTEXT: IAutoMovieActorContext = {
  skeleton: "human",
  gaits: [],
  position: { x: 1, y: 0, z: 2 },
  speed: 0,
  facingDeg: 90,
  eyeHeight: 1.6,
  restPose: { skeleton: "human", root: null, joints: [] },
};

function root(translation: IAutoMovieVector3, yawDeg: number): IAutoMovieTransform {
  const half: number = (yawDeg * Math.PI) / 360;
  return { translation, rotation: { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) }, scale: { x: 1, y: 1, z: 1 } };
}

function motion(transform: IAutoMovieTransform | null): IAutoMovieMotion {
  const key = (time: number): IAutoMovieKeyframe => ({
    time,
    easing: "linear",
    bezier: null,
    expression: null,
    pose: { skeleton: "human", root: transform, joints: [] },
  });
  return { id: "stand", skeleton: "human", duration: 1, loop: "none", keyframes: [key(0), key(1)] };
}

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `received ${actual}, expected ${expected}`);
}

describe("prepareResolveActorWorldFrame", () => {
  test("reads no frame without a motion", () => {
    assert.equal(prepareResolveActorWorldFrame(CONTEXT, undefined)(0.5), null);
  });

  test("reads no frame where the motion sets no root", () => {
    assert.equal(prepareResolveActorWorldFrame(CONTEXT, motion(null))(0.5), null);
  });

  test("places the root's translation in the staged yaw and composes the two yaws", () => {
    // The staged yaw maps the root's (0, 0, 3) to (3, 0, 0); 90 + 45 degrees of yaw face 135 degrees.
    const frame = prepareResolveActorWorldFrame(CONTEXT, motion(root({ x: 0, y: 0, z: 3 }, 45)))(0.5)!;
    near(frame.position.x, 4);
    near(frame.position.y, 0);
    near(frame.position.z, 2);
    near(frame.facingDeg, 135);
    near(frame.rotation.y, Math.sin((135 * Math.PI) / 360));
    near(frame.rotation.w, Math.cos((135 * Math.PI) / 360));
  });
});
