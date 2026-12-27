import assert from "node:assert/strict";
import { test } from "vitest";

import { stateBodies } from "../test/stateBodies";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { askKeys } from "./askKeys";

test("an absent middle key neither sets a value nor ends a keyed span", () => {
  const { staging, seconds, numbers } = stateBodies({
    bodies: [{ rig: createReachRig("arm", ["x", "x"], 1, 0), fixed: true }],
    instants: { start: 0, middle: 1, last: 2 },
    statements: [{
      type: "keys", id: "row", body: "arm", rank: 0, pace: { type: "keyed" },
      keys: ["start", "middle", "last"].map((id, index) => ({
        at: atMoment(id), values: [{ of: "h0", value: index === 1 ? 80 : 5 * index, rate: 5 }],
      })),
    }],
  });
  const row = staging.statements[numbers.get("row")!]!;
  assert.ok(row.statement.type === "keys");
  let reads = 0;
  const keyed = {
    ...row.statement,
    keys: row.statement.keys.map((key, index) => index !== 1 ? key : {
      ...key, values: key.values.map((entry) => ({
        ...entry, get value() {
          ++reads;
          return entry.value;
        },
      })),
    }),
  };
  const ask = () => askKeys(row, keyed, seconds, 1, "right").map(({ asked }) => asked.least);
  const middle = row.moments[1]!;
  seconds[middle] = Infinity;
  assert.deepEqual(ask(), [5]);
  seconds[row.moments[2]!] = Infinity;
  assert.deepEqual(ask(), []);
  assert.equal(reads, 0);
  seconds[middle] = 1;
  assert.deepEqual(ask(), [80]);
  assert.equal(reads, 1);
});
