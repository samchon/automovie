import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { listSparedSeconds } from "./listSparedSeconds";

describe("The seconds that may be left to the way through the others", (): void => {
  const span = {
    interval: { start: 1, end: 2 },
    worst: 1.206,
    seconds: Float64Array.of(1, 1.199, 1.206, 1.217, 2),
  };

  test("only former worst seconds inside the interval, other than the newest one, are spared", (): void => {
    assert.deepEqual([...listSparedSeconds(span, [1, 1.199, 1.206, 1.217, 2, 1.5], [])], [1.199, 1.217]);
    assert.deepEqual([...listSparedSeconds(span, [], [])], []);
  });

  test("a named second is solved in any case", (): void => {
    assert.deepEqual([...listSparedSeconds(span, [1.199, 1.217], [1.217])], [1.199]);
    // A name one step of the number line away names the same second.
    assert.deepEqual([...listSparedSeconds(span, [1.199, 1.217], [1.217 + Number.EPSILON])], [1.199]);
  });

  test("when all three nearby times are named none is spared", (): void => {
    assert.deepEqual([...listSparedSeconds(span, [1.199, 1.206, 1.217], [1.199, 1.206, 1.217])], []);
    assert.deepEqual([...listSparedSeconds(span, [1.199, 1.206, 1.217], [1.206])], [1.199, 1.217]);
  });
});
