import assert from "node:assert/strict";
import { test } from "vitest";

import { clockSeconds } from "../test/clockSeconds";
import { stateBodies } from "../test/stateBodies";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { prepareKeyed } from "./prepareKeyed";

test("the first and last arriving keys bound the activity of each coordinate separately", () => {
  const { staging, seconds, numbers } = stateBodies({
    bodies: [{ rig: createReachRig("arm", ["x", "y"], 1, 0), fixed: true }],
    instants: { start: 0, middle: 1, last: 2 },
    statements: [{
      type: "keys", id: "row", body: "arm", rank: 0, pace: { type: "keyed" },
      keys: [
        { at: atMoment("start"), values: [{ of: "h0", value: 0, rate: 5 }] },
        { at: atMoment("middle"), values: [{ of: "h0", value: 70 }, { of: "h1", value: 9 }] },
        { at: atMoment("last"), values: [{ of: "h0", value: 10, rate: 5 }] },
      ],
    }],
  });
  const row = staging.statements[numbers.get("row")!]!;
  const never = clockSeconds(0, 2, null)[2]!;
  seconds[row.moments[1]!] = never;
  const between = prepareKeyed(row, seconds);
  assert.deepEqual([...between.read(1)], [[0, { value: 5, rate: 5 }]]);
  assert.equal(between.has(3), false);
  seconds[row.moments[2]!] = never;
  const first = prepareKeyed(row, seconds);
  assert.equal(first.has(0), true);
  assert.equal(first.has(1), false);
  assert.equal(first.read(1).size, 0);
  seconds[row.moments[0]!] = never;
  assert.equal(prepareKeyed(row, seconds).has(0), false);
});
