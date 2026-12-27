import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanFootFrame } from "../../body-anatomy/IHumanFootFrame";
import { HUMAN_FOOT_PRIOR_PRIOR } from "../foot-prior/HUMAN_FOOT_PRIOR_PRIOR";
import { humanFootFrameOf } from "./humanFootFrameOf";

const TOLERANCE: number = 1e-9;

describe("humanFootFrameOf", () => {
  const frame: IHumanFootFrame.IFrame = humanFootFrameOf({ length: 260, breadth: 100, ankle: 70, ball: 195 });
  const [a, u]: readonly [number, number] = HUMAN_FOOT_PRIOR_PRIOR.ankle;

  test("puts the ankle's plan point on the vertical axis at any height", () => {
    near(frame.at(a, u, 40), [0, 40, 0]);
    near(frame.at(a, u, 0), [0, 0, 0]);
  });

  test("points the foot straight ahead, one length along and one breadth across", () => {
    near(frame.at(a + 1, u, 0), [260, 0, 0]);
    near(frame.at(a, u + 1, 0), [0, 0, 100]);
  });

  test("refuses a non-positive dimension", () => {
    assert.throws(() => humanFootFrameOf({ length: 0, breadth: 100, ankle: 70, ball: 195 }));
    assert.throws(() => humanFootFrameOf({ length: 260, breadth: -1, ankle: 70, ball: 195 }));
    assert.throws(() => humanFootFrameOf({ length: 260, breadth: 100, ankle: 0, ball: 195 }));
    assert.throws(() => humanFootFrameOf({ length: 260, breadth: 100, ankle: 70, ball: 0 }));
  });
});

function near(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - expected[k]!) <= TOLERANCE, `${actual} vs ${expected}`),
  );
}
