import type { IAutoMovieQuaternion, IAutoMovieResolvedBone } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IHumanFitTargetsReading } from "./IHumanFitTargetsReading";
import { prepareHumanFitTargetsExpressed } from "./prepareHumanFitTargetsExpressed";

const HALF: number = Math.SQRT1_2;

describe("prepareHumanFitTargetsExpressed", () => {
  // The frame at (0, 1, 0), turned a quarter about +y.
  const frame: IAutoMovieQuaternion = { x: 0, y: HALF, z: 0, w: HALF };
  const reading: IHumanFitTargetsReading = {
    points: [{ x: 9, y: 9, z: 9 }, { x: 0, y: 1, z: -1 }],
    turns: [{ x: 0, y: 0, z: 0, w: 1 }, frame],
    bones: [] as (IAutoMovieResolvedBone | undefined)[],
  };

  test("reads the indexed effector's point and turn in the goal frame", () => {
    const at = prepareHumanFitTargetsExpressed(1, "rightHand")({ x: 0, y: 1, z: 0 }, frame)(reading);
    // -z turned back a quarter about +y reads +x.
    assert.ok(Math.abs(at.point.x - 1) <= 1e-12 && Math.abs(at.point.y) <= 1e-12 && Math.abs(at.point.z) <= 1e-12);
    assert.ok(Math.abs(Math.abs(at.turn.w) - 1) <= 1e-12);
  });

  test("shares one anchor, its bone and the frame's inverse, across reads", () => {
    const read = prepareHumanFitTargetsExpressed(1, "rightHand")({ x: 0, y: 1, z: 0 }, frame);
    const a = read(reading);
    const b = read(reading);
    assert.equal(a.anchor, b.anchor);
    assert.equal(a.anchor!.bone, "rightHand");
    const q: IAutoMovieQuaternion = a.anchor!.inverse;
    assert.ok(Math.abs(q.x) <= 1e-12 && Math.abs(q.y + HALF) <= 1e-12 && Math.abs(q.z) <= 1e-12 && Math.abs(q.w - HALF) <= 1e-12);
  });
});
