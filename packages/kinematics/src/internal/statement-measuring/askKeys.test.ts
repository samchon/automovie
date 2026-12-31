import assert from "node:assert/strict";
import { test } from "vitest";

import { stateBodies } from "../test/stateBodies";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { askKeys } from "./askKeys";
import { measureStatement } from "./measureStatement";

test("a prepared statement reads each key once per clock across both sides and reverse seeks", () => {
  for (const count of [8, 16]) {
    const names = Array.from({ length: count }, (_, i) =>
      i === 0 ? "start" : i === count - 1 ? "last" : "t" + i);
    const { staging, seconds, pose, numbers, unknowns } = stateBodies({
      bodies: [{ rig: createReachRig("arm", ["x", "y"], 1, 0), fixed: true }],
      instants: Object.fromEntries(names.map((name, index) => [name, index])),
      statements: [{
        type: "keys", id: "row", body: "arm", rank: 0, pace: { type: "keyed" },
        keys: names.map((name, index) => ({
          at: atMoment(name), values: [{ of: "h0", value: index, rate: 1 }],
        })),
      }],
    });
    const statement = numbers.get("row")!;
    const row = staging.statements[statement]!;
    assert.ok(row.statement.type === "keys");
    let visits = 0;
    const keys = row.statement.keys.map(({ at, values }) => ({
      at, get values() { ++visits; return values; },
    }));
    const counted = { ...row, statement: { ...row.statement, keys } };
    const timed = {
      ...staging, statements: staging.statements.map((one, n) => n === statement ? counted : one),
    };
    const read = measureStatement.prepare();
    const edited = seconds.slice();
    edited[row.moments[1]!] = 1.5;
    for (const clock of [seconds, edited, seconds]) {
      visits = 0;
      for (const side of ["right", "left"] as const)
        for (let i = 0; i < count; ++i) {
          const second = side === "right" ? i : count - 1 - i;
          const input = {
            statement, seconds: clock, second, side, unknowns, pose,
            kept: [], ways: [], moved: [], solids: null, bases: null,
          };
          const fresh = measureStatement({ ...input, staging });
          assert.equal(fresh.success, true);
          assert.deepEqual(read({ ...input, staging: timed }), fresh);
        }
      assert.equal(visits, count);
    }
  }
});

test("only the last value of each coordinate at a moment can ask for its rate", () => {
  for (const rate of [0, 0.5])
    for (const reversed of [false, true]) {
      const rowValues = [{ of: "h0", value: 3, rate }, { of: "h1", value: 4 }];
      if (reversed) rowValues.reverse();
      const { staging, seconds, numbers } = stateBodies({
        bodies: [{ rig: createReachRig("arm", ["x", "y"], 1, 0), fixed: true }],
        instants: { start: 0, middle: 1, last: 2 },
        statements: [{
          type: "keys", id: "row", body: "arm", rank: 0, pace: { type: "eased", peak: 0.5 },
          keys: [
            { at: atMoment("start"), values: [{ of: "h1", value: 2, rate: 1 }] },
            { at: atMoment("middle"), values: rowValues },
            { at: atMoment("last"), values: [{ of: "h1", value: 5 }] },
          ],
        }],
      });
      const row = staging.statements[numbers.get("row")!]!;
      assert.ok(row.statement.type === "keys");
      seconds[row.moments[0]!] = 1;
      let visits = 0;
      const keys = row.statement.keys.map(({ at, values }) => ({
        at, get values() {
          ++visits;
          return values;
        },
      }));
      for (const side of ["left", "right"] as const) {
        const asked = askKeys(row, { ...row.statement, keys }, seconds, 1, side);
        assert.deepEqual(asked.map(({ use, placeOnly, asked }) =>
          [use.coordinates[0], asked.least, placeOnly === true, asked.leastRate]),
        [[1, 4, true, 0], [0, 3, false, rate]]);
        const keyed = askKeys(row, { ...row.statement, keys, pace: { type: "keyed" } }, seconds, 1, side);
        assert.deepEqual(keyed.map(({ placeOnly }) => placeOnly), [undefined, undefined]);
      }
      assert.equal(visits, 4 * keys.length);
    }
});

test("only the last reachable key of each coordinate can leave its final rate to the curve", () => {
  const { staging, seconds, numbers } = stateBodies({
    bodies: [{ rig: createReachRig("arm", ["x", "y"], 1, 0), fixed: true }],
    instants: { start: 0, middle: 1, last: 2 },
    statements: [{
      type: "keys", id: "row", body: "arm", rank: 0, pace: { type: "keyed" },
      keys: [
        { at: atMoment("start"), values: [{ of: "h0", value: 0 }, { of: "h1", value: 1 }] },
        { at: atMoment("middle"), values: [{ of: "h0", value: 2, rate: 0 }, { of: "h1", value: 3 }] },
        { at: atMoment("last"), values: [{ of: "h0", value: 4 }, { of: "h1", value: 5, rate: 0 }] },
      ],
    }],
  });
  const row = staging.statements[numbers.get("row")!]!;
  assert.ok(row.statement.type === "keys");
  let visits = 0;
  const stated = {
    ...row.statement,
    keys: row.statement.keys.map(({ at, values }) => ({ at, get values() {
      ++visits;
      return values;
    } })),
  };
  for (const side of ["left", "right"] as const) {
    const final = row.moments[2]!;
    const flags = (second: number) => askKeys(row, stated, seconds, second, side)
      .map(({ inferredRate, placeOnly }) => [inferredRate, placeOnly]);
    seconds[final] = 2;
    assert.deepEqual(flags(1), [[undefined, undefined], [undefined, undefined]]);
    assert.deepEqual(flags(2), [[true, undefined], [undefined, undefined]]);
    seconds[final] = 1;
    assert.deepEqual(flags(1), [[true, undefined], [undefined, undefined]]);
    seconds[final] = Infinity;
    assert.deepEqual(flags(1), [[undefined, undefined], [true, undefined]]);
  }
  assert.equal(visits, 8 * stated.keys.length);
});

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
