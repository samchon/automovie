import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { minimizeHumanNailRoll } from "./minimizeHumanNailRoll";

describe("minimizeHumanNailRoll", () => {
  test("an upright bed excludes distant rolls before evaluating their rings", () => {
    let calls: number = 0;
    let widest: number = 0;
    const [angle, cost] = minimizeHumanNailRoll(
      (by: number): number => {
        ++calls;
        widest = Math.max(widest, Math.abs(by));
        return by;
      },
      0,
      0.2,
      0.01,
    );
    assert.ok(Math.abs(angle) < 1e-9);
    assert.ok(cost < 1e-14);
    assert.ok(widest < Math.PI / 20);
    assert.ok(calls <= 47);
  });

  test("a better fit away from the prior survives a local minimum at zero", () => {
    // At zero the mismatch is one. At 0.8 radians the bed levels exactly.
    const [angle, cost] = minimizeHumanNailRoll(
      (by: number): number => Math.min(1 + by * by, 10 * Math.abs(by - 0.8)),
      0,
      1,
      0.1,
    );
    assert.ok(Math.abs(angle - 0.8) < 1e-4);
    assert.ok(cost < 0.64);
  });

  test("either end of the allowed absolute roll can win after a frame update", () => {
    for (const sign of [-1, 1]) {
      const [angle] = minimizeHumanNailRoll(
        (by: number): number => by - sign * 3,
        0.25,
        1,
        0.01,
      );
      assert.ok(Math.abs(0.25 + angle - (sign * Math.PI) / 2) < 1e-9);
    }
  });
});
