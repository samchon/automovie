import assert from "node:assert/strict";
import { test } from "vitest";

import { findHumanFlightTakeoffs } from "./findHumanFlightTakeoffs";

test("pairs a flight with the takeoff its over names, at the base, a stage or a part", (): void => {
  assert.deepEqual(
    [...findHumanFlightTakeoffs({
      base: { type: "input", operation: "flightTakeoff", index: 0 },
      parts: [{ type: "input", operation: "flight", index: 1, over: [0] }],
    })],
    [[1, 0]],
  );
  assert.deepEqual(
    [...findHumanFlightTakeoffs({
      base: { type: "input", operation: "stand", index: 0 },
      stages: [{ operation: "flightTakeoff", index: 1 }],
      parts: [
        { type: "input", operation: "flight", index: 2, over: [1] },
        { type: "input", operation: "flightTakeoff", index: 3 },
        { type: "input", operation: "flight", index: 4, over: [0, 3] },
      ],
    } as Parameters<typeof findHumanFlightTakeoffs>[0])],
    [[2, 1], [4, 3]],
  );
  assert.equal(
    findHumanFlightTakeoffs({
      base: { type: "input", operation: "flightTakeoff", index: 0 },
      parts: [{ type: "input", operation: "flight", index: 1 }],
    }).size,
    0,
  );
});
