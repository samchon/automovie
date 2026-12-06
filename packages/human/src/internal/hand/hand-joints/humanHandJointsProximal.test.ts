import type { AutoMovieVector3Tuple, IAutoMovieHumanHandFrame } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanHandJointsProximal } from "./humanHandJointsProximal";

const TOLERANCE: number = 1e-12;

describe("humanHandJointsProximal", () => {
  const identity: IAutoMovieHumanHandFrame = { along: [1, 0, 0], across: [0, 1, 0], palmar: [0, 0, 1] };
  // The same frame turned a quarter about +x: y to z, z to -y.
  const turned: IAutoMovieHumanHandFrame = { along: [1, 0, 0], across: [0, 0, 1], palmar: [0, -1, 0] };

  test("returns a unit direction for every finger", () => {
    for (let index: number = 1; index <= 4; index++) {
      const p: AutoMovieVector3Tuple = humanHandJointsProximal(index, identity);
      assert.ok(Math.abs(Math.hypot(...p) - 1) <= TOLERANCE);
    }
  });

  test("follows the hand's frame: turning the frame turns the phalanx with it", () => {
    for (let index: number = 1; index <= 4; index++) {
      const a: AutoMovieVector3Tuple = humanHandJointsProximal(index, identity);
      const b: AutoMovieVector3Tuple = humanHandJointsProximal(index, turned);
      near(b, [a[0], -a[2], a[1]]);
    }
  });
});

function near(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - (expected[k] ?? Number.NaN)) <= TOLERANCE, `${actual} vs ${expected}`),
  );
}
