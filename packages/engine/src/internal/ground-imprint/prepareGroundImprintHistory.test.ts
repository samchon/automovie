import type { IAutoMovieMotionGround } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IGroundImprintStamp } from "./IGroundImprintStamp";
import { prepareGroundImprintHistory } from "./prepareGroundImprintHistory";

describe("prepareGroundImprintHistory", () => {
  // A floor rising 0.1 m per metre of x, with a fixed normal and friction.
  const ground: IAutoMovieMotionGround = {
    height: (x: number): number => 0.1 * x,
    normal: () => ({ x: 0, y: 1, z: 0 }),
    friction: () => 0.8,
  };
  // A 2 cm press over x in [0, 1] from 1 s and a 5 cm one over [2, 3] from 2 s.
  const stamps: IGroundImprintStamp[] = [
    { bounds: { left: 0, right: 1, near: 0, far: 1 }, time: 1, read: () => 0.02 },
    { bounds: { left: 2, right: 3, near: 0, far: 1 }, time: 2, read: () => 0.05 },
  ];
  const at = prepareGroundImprintHistory(ground, stamps);

  test("returns the bare ground before the first press", () => {
    assert.equal(at(0.5), ground);
  });

  test("sinks only the started presses and drops their normals", () => {
    const later: IAutoMovieMotionGround = at(1.5);
    assert.ok(Math.abs(later.height(0.5, 0.5) - (0.05 - 0.02)) < 1e-15);
    assert.equal(later.normal!(0.5, 0.5), null);
    // The second press has not started at 1.5 s.
    assert.ok(Math.abs(later.height(2.5, 0.5) - 0.25) < 1e-15);
    assert.deepEqual(later.normal!(2.5, 0.5), { x: 0, y: 1, z: 0 });
    assert.equal(later.friction!(0, 0), 0.8);
    assert.ok(Math.abs(at(2).height(2.5, 0.5) - (0.25 - 0.05)) < 1e-15);
  });

  test("samples height and normal from one reading", () => {
    const later: IAutoMovieMotionGround = at(2);
    const pressed = later.sample!(0.5, 0.5);
    assert.ok(Math.abs(pressed.height - 0.03) < 1e-15);
    assert.equal(pressed.normal, null);
    const unpressed = later.sample!(1.5, 0.5);
    assert.ok(Math.abs(unpressed.height - 0.15) < 1e-15);
    assert.deepEqual(unpressed.normal, { x: 0, y: 1, z: 0 });
  });
});
