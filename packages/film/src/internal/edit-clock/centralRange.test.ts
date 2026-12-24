import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISourceRange } from "./ISourceRange";
import { centralRange } from "./centralRange";
import { displayTime } from "./displayTime";
import { exactSeconds } from "./exactSeconds";

/** A shot of four seconds with two events of its own clock. */
const shot: ISourceRange = { start: exactSeconds(3), end: exactSeconds(7), events: [
  { id: "knock", second: exactSeconds(1) }, { id: "open", second: exactSeconds(2.5) },
] };

test("a trim takes what it selects of the shot, and says when that is not all it asked", (): void => {
  for (const [trim, start, end, whole] of [
    [null, 0, 4, true],
    [{ type: "seconds", start: 1, duration: 2 }, 1, 3, true],
    [{ type: "events", start: "knock", end: "open" }, 1, 2.5, true],
    [{ type: "seconds", start: 3, duration: 2 }, 3, 4, false],
    [{ type: "seconds", start: -1, duration: 2 }, 0, 1, false],
    [{ type: "seconds", start: 5, duration: 1 }, 0, 4, false],
    [{ type: "seconds", start: 1, duration: 0 }, 0, 4, false],
    [{ type: "events", start: "open", end: "knock" }, 0, 4, false],
    [{ type: "events", start: "knock", end: "close" }, 1, 4, false],
    [{ type: "events", start: "ring", end: "open" }, 0, 2.5, false],
  ] as const) {
    const { offset, limit, reason } = centralRange(trim as Parameters<typeof centralRange>[0], shot);
    assert.deepEqual([displayTime(offset), displayTime(limit), reason === null], [start, end, whole], JSON.stringify(trim));
  }
});