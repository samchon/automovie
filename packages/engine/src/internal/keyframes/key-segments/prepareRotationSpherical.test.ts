import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { makeMotionKeyFraction, toMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction";
import { prepareRotationSpherical } from "./prepareRotationSpherical";

const turn = (angle: number): IAutoMovieQuaternion => ({ x: 0, y: Math.sin(angle / 2), z: 0, w: Math.cos(angle / 2) });
const one = makeMotionKeyFraction(1n);

describe("prepareRotationSpherical", () => {
  test("passes through its keys", () => {
    const at = prepareRotationSpherical(turn(0), turn(0.4), turn(1), turn(1.2), one, one, one);
    assert.ok(at !== undefined);
    for (const [u, angle] of [[0, 0.4], [1, 1]] as const) {
      const q = at(u);
      assert.ok(Math.abs(q.y - Math.sin(angle / 2)) <= 1e-15 && Math.abs(q.w - Math.cos(angle / 2)) <= 1e-15);
    }
  });

  test("reproduces a uniform turn about one axis on evenly spaced keys", () => {
    // Catmull–Rom reproduces linear data, and turns about one axis commute.
    const at = prepareRotationSpherical(turn(0), turn(0.5), turn(1), turn(1.5), one, one, one);
    assert.ok(at !== undefined);
    for (const u of [0.25, 0.5, 0.75]) {
      const q = at(u);
      const angle: number = 0.5 + 0.5 * u;
      assert.ok(Math.abs(q.y - Math.sin(angle / 2)) <= 1e-15 && Math.abs(q.w - Math.cos(angle / 2)) <= 1e-15);
    }
  });

  test("refuses cubic weights that overflow next to a subnormal neighbour span", () => {
    const at = prepareRotationSpherical(turn(0), turn(0.5), turn(1), turn(1.5), toMotionKeyFraction(Number.MIN_VALUE), toMotionKeyFraction(2 ** 1000), one);
    assert.equal(at, undefined);
  });
});
