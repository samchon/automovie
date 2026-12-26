import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { near } from "../test/trial/near";
import { findFirstTouch } from "./findFirstTouch";

const tolerance = { time: 0.001, distance: 0.005 };

describe("The first touch before an overlap", (): void => {
  test("two that come together are found where nothing lies between them any more", (): void => {
    for (const speed of [0.5, 40]) {
      const first = findFirstTouch({ gapAt: (second) => speed * (2 - second), from: 3, low: 0, tolerance });
      assert.equal(first?.isOpen, false);
      assert.ok(first.second <= 2);
      near(speed * (2 - first.second), 0, tolerance.distance, "the gap that is left");
      near(first.second, 2, tolerance.time, "the second");
    }
  });

  test("of two touches the later one belongs to the overlap", (): void => {
    const first = findFirstTouch({ gapAt: (second) => Math.cos(Math.PI * second), from: 2.8, low: 0, tolerance });
    near(first!.second, 2.5, tolerance.time, "the second");
  });

  test("what touches from the least second on has no first touch", (): void => {
    assert.deepEqual(findFirstTouch({ gapAt: () => -0.1, from: 3, low: 1, tolerance }), { second: 1, isOpen: true });
  });

  test("a jump into an overlap is no touch, and neither is a distance that nobody knows", (): void => {
    let jumpCalls: number = 0;
    assert.equal(
      findFirstTouch({
        gapAt: (second) => {
          ++jumpCalls;
          return second < 2 ? 1 : -1;
        },
        from: 3,
        low: 0,
        tolerance,
      }),
      null,
    );
    assert.ok(jumpCalls < 30, `expected bounded evaluations on jump, got ${jumpCalls}`);
    assert.equal(findFirstTouch({ gapAt: () => null, from: 3, low: 0, tolerance }), null);
  });
});
