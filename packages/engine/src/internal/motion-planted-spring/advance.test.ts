import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { advance } from "./advance";

describe("advance", () => {
  test("follows the uniformly accelerated path from the sample", () => {
    const from = {
      time: 1,
      position: { forward: 1, up: 2 },
      velocity: { forward: 3, up: -1 },
      acceleration: { forward: 2, up: -10 },
    };
    const next = advance(from, 1.5);
    assert.deepEqual(next, {
      time: 1.5,
      position: { forward: 1 + 1.5 + 0.25, up: 2 - 0.5 - 1.25 },
      velocity: { forward: 4, up: -6 },
      acceleration: from.acceleration,
    });
  });
  test("returns the same state at its own time", () => {
    const from = { time: 2, position: { forward: 1, up: 1 }, velocity: { forward: 1, up: 1 }, acceleration: { forward: 1, up: 1 } };
    assert.deepEqual(advance(from, 2), from);
  });
});
