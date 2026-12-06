import type {
  IAutoMovieActorContext,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareResolveBoneTarget } from "./prepareResolveBoneTarget";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const UNIT = { x: 1, y: 1, z: 1 };
// The spine rests at (0, 1.25, 0.5) in the actor's own frame.
const RIG: IAutoMovieSkeleton = {
  id: "human",
  bones: [
    { bone: "hips", parent: null, rest: { translation: { x: 0, y: 1, z: 0 }, rotation: IDENTITY, scale: UNIT }, constraint: null },
    { bone: "spine", parent: "hips", rest: { translation: { x: 0, y: 0.25, z: 0.5 }, rotation: IDENTITY, scale: UNIT }, constraint: null },
  ],
};

// Staged at (2, 0, 3) and facing 90 degrees, so the actor's (x, y, z) lands on (z, y, -x).
const CONTEXT: IAutoMovieActorContext = {
  skeleton: "human",
  gaits: [],
  position: { x: 2, y: 0, z: 3 },
  speed: 0,
  facingDeg: 90,
  eyeHeight: 1.6,
  restPose: { skeleton: "human", root: null, joints: [] },
  rig: RIG,
};

function motion(root: IAutoMovieTransform): IAutoMovieMotion {
  const key = (time: number): IAutoMovieKeyframe => ({
    time,
    easing: "linear",
    bezier: null,
    expression: null,
    pose: { skeleton: "human", root, joints: [] },
  });
  return { id: "shift", skeleton: "human", duration: 1, loop: "none", keyframes: [key(0), key(1)] };
}

function close(actual: IAutoMovieVector3 | null, expected: IAutoMovieVector3): void {
  assert.ok(actual !== null);
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(Math.abs(actual[axis] - expected[axis]) <= 1e-12, `${axis}: received ${actual[axis]}, expected ${expected[axis]}`);
}

describe("prepareResolveBoneTarget", () => {
  test("reads nothing for a target other than a bone or an actor without a rig", () => {
    assert.equal(prepareResolveBoneTarget({ kind: "point", point: { x: 0, y: 0, z: 0 } }, CONTEXT, undefined)(0), null);
    const { rig: _rig, ...bare } = CONTEXT;
    assert.equal(prepareResolveBoneTarget({ kind: "bone", node: "ann", bone: "spine" }, bare, undefined)(0), null);
    assert.equal(prepareResolveBoneTarget({ kind: "bone", node: "ann", bone: "spine" }, undefined, undefined)(0), null);
  });

  test("places the bone of the rest pose in the staged frame without a motion", () => {
    // (0, 1.25, 0.5) turns to (0.5, 1.25, 0) and shifts by (2, 0, 3).
    close(prepareResolveBoneTarget({ kind: "bone", node: "ann", bone: "spine" }, CONTEXT, undefined)(0.5), { x: 2.5, y: 1.25, z: 3 });
  });

  test("places the bone of the sampled pose, root included", () => {
    // The root shifts the spine to (1, 1.25, 0.5), which turns to (0.5, 1.25, -1).
    const shifted = motion({ translation: { x: 1, y: 0, z: 0 }, rotation: IDENTITY, scale: UNIT });
    close(prepareResolveBoneTarget({ kind: "bone", node: "ann", bone: "spine" }, CONTEXT, shifted)(0.5), { x: 2.5, y: 1.25, z: 2 });
  });

  test("reads nothing for a bone the rig lacks", () => {
    assert.equal(prepareResolveBoneTarget({ kind: "bone", node: "ann", bone: "head" }, CONTEXT, undefined)(0), null);
  });
});
