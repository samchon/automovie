import type { AutoMovieVector3Tuple, IAutoMovieHumanFootFrame } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_FOOT_PRIOR_PRIOR } from "../foot-prior/HUMAN_FOOT_PRIOR_PRIOR";
import { humanFootFrameOf } from "./humanFootFrameOf";

const TOLERANCE: number = 1e-9;

describe("humanFootFrameOf", () => {
  const frame: IAutoMovieHumanFootFrame.IFrame = humanFootFrameOf({ length: 260, breadth: 100, ankle: 70 });
  const [a, u]: readonly [number, number] = HUMAN_FOOT_PRIOR_PRIOR.ankle;

  test("puts the ankle's plan point on the vertical axis at any height", () => {
    near(frame.at(a, u, 40), [0, 40, 0]);
    near(frame.at(a, u, 0), [0, 0, 0]);
  });

  test("spans one foot length along and one breadth across, the across axis being the lateral direction", () => {
    const along: AutoMovieVector3Tuple = frame.at(a + 1, u, 0);
    const across: AutoMovieVector3Tuple = frame.at(a, u + 1, 0);
    assert.ok(Math.abs(Math.hypot(...along) - 260) <= TOLERANCE);
    near(across, [100 * frame.lateral[0], 100 * frame.lateral[1], 100 * frame.lateral[2]]);
    assert.ok(Math.abs(Math.hypot(...frame.lateral) - 1) <= TOLERANCE);
    assert.equal(frame.lateral[1], 0);
    assert.ok(Math.abs(along[0] * frame.lateral[0] + along[2] * frame.lateral[2]) <= TOLERANCE);
  });

  test("keeps the dimensions as given", () => {
    assert.equal(frame.L, 260);
    assert.equal(frame.B, 100);
    assert.equal(frame.H, 70);
  });

  test("refuses a non-positive dimension", () => {
    assert.throws(() => humanFootFrameOf({ length: 0, breadth: 100, ankle: 70 }));
    assert.throws(() => humanFootFrameOf({ length: 260, breadth: -1, ankle: 70 }));
    assert.throws(() => humanFootFrameOf({ length: 260, breadth: 100, ankle: 0 }));
  });
});

function near(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - (expected[k] ?? Number.NaN)) <= TOLERANCE, `${actual} vs ${expected}`),
  );
}
