import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { XpbdWorldRuntime } from "../xpbd-world/XpbdWorldRuntime";
import { applyXpbdPointCorrection } from "./applyXpbdPointCorrection";
import { applyXpbdRotationCorrection } from "./applyXpbdRotationCorrection";
import { prepareXpbdPositionalCorrection } from "./prepareXpbdPositionalCorrection";
import { readXpbdConstraintWeight } from "./readXpbdConstraintWeight";

describe("XPBD correction math", () => {
  it("uses the accumulated multiplier when applying compliant bilateral correction", () => {
    const first: AutoMovieEngineXpbdBody = body(0, true);
    const second: AutoMovieEngineXpbdBody = body(1, true);
    const correct = prepareXpbdPositionalCorrection(2, 1);
    assert.equal(readXpbdConstraintWeight(first, X, ZERO), 1 / 2);
    assert.equal(correct(first, second, X, 5, ZERO, ZERO, 1), 1);
    assert.deepEqual(first.center, { x: 1 / 2, y: 0, z: 0 });
    assert.deepEqual(second.center, { x: -1 / 2, y: 0, z: 0 });
  });

  it("leaves a fixed or singular pair unchanged", () => {
    const fixed: AutoMovieEngineXpbdBody = body(0, false);
    const correct = prepareXpbdPositionalCorrection(0, 1);
    assert.equal(correct(fixed, null, X, 1, ZERO, ZERO, 0), 0);
    applyXpbdPointCorrection(fixed, null, X, ZERO, ZERO);
    applyXpbdRotationCorrection(fixed, null, X);
    assert.deepEqual(fixed.center, ZERO);
    assert.deepEqual(fixed.orientation, IDENTITY);
  });

  it("closes a three-axis point gap and turns a free body around its centre", () => {
    const first: AutoMovieEngineXpbdBody = body(0, true);
    const second: AutoMovieEngineXpbdBody = body(1, true);
    applyXpbdPointCorrection(first, second, { x: 2, y: 4, z: 6 }, ZERO, ZERO);
    assert.deepEqual(first.center, { x: 1, y: 2, z: 3 });
    assert.deepEqual(second.center, { x: -1, y: -2, z: -3 });

    first.inertia = { x: 1, y: 2, z: 4 };
    first.freezeInverseInertia();
    applyXpbdRotationCorrection(first, null, X);
    assert.deepEqual(first.center, { x: 1, y: 2, z: 3 });
    assert.ok(Math.abs(first.orientation.x - 0.5 / Math.sqrt(1.25)) <= 1e-15);
    assert.ok(Math.abs(first.orientation.y) <= 1e-15 && Math.abs(first.orientation.z) <= 1e-15);
    assert.ok(Math.abs(first.orientation.w - 1 / Math.sqrt(1.25)) <= 1e-15);
  });
});

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function body(handle: number, dynamic: boolean): AutoMovieEngineXpbdBody {
  const runtime: XpbdWorldRuntime = new XpbdWorldRuntime(
    {
      gravity: ZERO,
      bodies: [],
      colliders: [],
      joints: [],
      timestep: 1 / 60,
      allowedError: 0.001,
      contactFrequency: 30,
      adoptJoint: () => {
        throw new Error("Correction fixtures have no joints");
      },
    },
    ZERO,
  );
  runtime.resume(handle);
  const value: AutoMovieEngineXpbdBody = runtime.createBody(dynamic, {
    position: ZERO,
    rotation: IDENTITY,
  });
  value.bodyMass = 2;
  return value;
}
