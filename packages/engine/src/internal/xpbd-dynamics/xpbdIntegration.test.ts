import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { XpbdWorldRuntime } from "../xpbd-world/XpbdWorldRuntime";
import { freezeXpbdInertiaMap } from "./freezeXpbdInertiaMap";
import { multiplyXpbdInertiaMatrix } from "./multiplyXpbdInertiaMatrix";
import { prepareDeriveXpbdVelocity } from "./prepareDeriveXpbdVelocity";
import { preparePredictXpbdBody } from "./preparePredictXpbdBody";
import { prepareXpbdInertiaApply } from "./prepareXpbdInertiaApply";

describe("XPBD substep integration", () => {
  it("predicts one semi-implicit substep from the world gravity and body force", () => {
    const body: AutoMovieEngineXpbdBody = makeBody(true);
    body.velocity = { x: 1, y: 2, z: 3 };
    body.angularVelocity = { x: 2, y: 0, z: 0 };
    body.force = { x: 4, y: 0, z: 0 };
    body.gravityScale = 0.5;
    body.inertia = { x: 2, y: 3, z: 4 };
    preparePredictXpbdBody({ x: 0, y: -8, z: 0 }, 0.5)(body);
    assert.deepEqual(body.previousCenter, START);
    assert.deepEqual(body.previousOrientation, IDENTITY);
    assert.deepEqual(body.velocity, { x: 2, y: 0, z: 3 });
    assert.deepEqual(body.center, { x: 11, y: 20, z: 31.5 });
    assert.ok(Math.abs(body.orientation.x - 0.5 / Math.sqrt(1.25)) <= 1e-15);
    assert.ok(Math.abs(body.orientation.y) <= 1e-15 && Math.abs(body.orientation.z) <= 1e-15);
    assert.ok(Math.abs(body.orientation.w - 1 / Math.sqrt(1.25)) <= 1e-15);
  });

  it("derives centre velocity and uses the short arc after consuming a kinematic pose", () => {
    const body: AutoMovieEngineXpbdBody = makeBody(false);
    body.next = {
      position: { x: 8, y: 21, z: 34 },
      rotation: { x: 0, y: 0, z: -0.6, w: -0.8 },
    };
    const derive = prepareDeriveXpbdVelocity(0.5);
    preparePredictXpbdBody(ZERO, 0.5, (moved): void => {
      assert.equal(moved.next, undefined);
      derive(moved);
    })(body);
    assert.deepEqual(body.velocity, { x: -4, y: 2, z: 8 });
    assert.equal(body.angularVelocity.z, 2.4);
  });

  it("stores inertia images in row-major order and applies the same vector map", () => {
    const cycle: IAutoMovieQuaternion = { x: 0.5, y: 0.5, z: 0.5, w: 0.5 };
    const apply = prepareXpbdInertiaApply(cycle, IDENTITY, ({ x, y, z }) => ({
      x: 2 * x,
      y: 3 * y,
      z: 5 * z,
    }));
    const matrix: number[] = freezeXpbdInertiaMap(apply);
    assert.deepEqual(matrix, [5, 0, 0, 0, 2, 0, 0, 0, 3]);
    assert.deepEqual(multiplyXpbdInertiaMatrix(matrix, { x: 2, y: 3, z: 4 }), {
      x: 10,
      y: 6,
      z: 12,
    });
  });
});

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const START: IAutoMovieVector3 = { x: 10, y: 20, z: 30 };
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function makeBody(dynamic: boolean): AutoMovieEngineXpbdBody {
  const body: AutoMovieEngineXpbdBody = new XpbdWorldRuntime(
    {
      gravity: ZERO,
      bodies: [],
      colliders: [],
      joints: [],
      timestep: 1 / 60,
      allowedError: 0.001,
      contactFrequency: 30,
      adoptJoint: () => {
        throw new Error("A lone body has no joints");
      },
    },
    ZERO,
  ).createBody(dynamic, { position: START, rotation: IDENTITY });
  body.bodyMass = 2;
  return body;
}
