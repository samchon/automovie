import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanContactFreedom } from "./prepareHumanContactFreedom";

describe("prepareHumanContactFreedom", async () => {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(await humanFixtureBody("m-average"), {});
  const quarter = (axis: { x: number; y: number; z: number }): IAutoMovieQuaternion =>
    AutoMovieEngineQuaternion.prepareAxisAngle(axis)(90);
  // A frame turned a quarter about +X: its +Y is world +Z.
  const tilted: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: { position: { x: 0, y: 0, z: 1 }, rotation: quarter({ x: 1, y: 0, z: 0 }) },
  };

  test("passes a freedom that names no path or frame, or none, through as it is", (): void => {
    const fixed: IAutoMovieMotionContactFreedom = { type: "fixed" };
    assert.equal(prepareHumanContactFreedom(context, fixed)(0, { x: 0, y: 0, z: 0 }, quarter({ x: 0, y: 1, z: 0 })), fixed);
    assert.equal(prepareHumanContactFreedom(context, undefined)(0, { x: 0, y: 0, z: 0 }, quarter({ x: 0, y: 1, z: 0 })), undefined);
  });

  test("states a slab normal another frame names in the hand's frame, keeping its turn and bias", (): void => {
    const read = prepareHumanContactFreedom(context, {
      type: "slab",
      normal: { x: 0, y: 1, z: 0 },
      of: tilted,
      turn: { from: -10, to: 10 },
    });
    // The frame's +Y is world +Z, which a hand turned the same quarter
    // holds as its own +Y.
    const slab = read(0, { x: 0, y: 0, z: 0 }, quarter({ x: 1, y: 0, z: 0 }));
    if (slab?.type !== "slab") return assert.fail(slab?.type);
    assert.ok(vclose(slab.normal, { x: 0, y: 1, z: 0 }, 1e-12));
    assert.deepEqual(slab.turn, { from: -10, to: 10 });
    assert.equal(slab.of, undefined);
    assert.equal("bias" in slab, false);
  });

  test("resolves a path into the cylinder the contact is on at the second", (): void => {
    const read = prepareHumanContactFreedom(context, { type: "path", along: tilted, length: 2 });
    // The run's +X stays world +X under the frame's turn; the contact sits
    // 0.4 m ahead of its centre.
    const cylinder = read(0, { x: 0.4, y: 0, z: 1 }, AutoMovieEngineQuaternion.identity());
    if (cylinder?.type !== "cylinder") return assert.fail(cylinder?.type);
    assert.ok(vclose(cylinder.axis, { x: 1, y: 0, z: 0 }, 1e-12));
    assert.ok(Math.abs(cylinder.slide!.back - 1.4) < 1e-12 && Math.abs(cylinder.slide!.ahead - 0.6) < 1e-12);
  });
});
