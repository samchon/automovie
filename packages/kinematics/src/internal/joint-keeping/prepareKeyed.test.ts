import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareActivity } from "../frame-moving/prepareActivity";
import { askKeys } from "../statement-measuring/askKeys";
import { clockSeconds } from "../test/clockSeconds";
import { stateBodies } from "../test/stateBodies";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { meetAt } from "../test/trial/meetAt";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { prepareKeyed } from "./prepareKeyed";

test.each([8, 16])("activity ignores %i disjoint key rows outside their reachable interval", (count) => {
  const instants: Record<string, number> = { start: 0, last: count * 2 };
  for (let i = 0; i < count * 2; ++i) instants["t" + i] = i;
  const { staging, seconds, numbers } = stateBodies({
    bodies: [{ rig: createReachRig("axis", ["x"], 1, 0), fixed: true }],
    instants,
    statements: Array.from({ length: count }, (_, i) => ({
      type: "keys" as const, id: "row" + i, body: "axis", rank: 0, pace: { type: "keyed" as const },
      keys: [2 * i, 2 * i + 1].map((time) => ({
        at: atMoment("t" + time), values: [{ of: "h0", value: time }],
      })),
    })),
  });
  const selected = Array.from({ length: count }, (_, i) => numbers.get("row" + i)!);
  let visits: number = 0;
  const statements = new Proxy(staging.statements, {
    get(target, field, receiver) {
      if (typeof field === "string" && /^\d+$/.test(field)) ++visits;
      return Reflect.get(target, field, receiver);
    },
  });
  const edited = seconds.slice();
  const last = staging.statements[selected[count - 1]!]!;
  edited[last.moments[1]!] = Infinity;
  for (const clock of [seconds, edited, seconds]) {
    visits = 0;
    const activity = prepareActivity({ ...staging, statements }, clock);
    for (let i = count - 1; i >= 0; --i) {
      const active = clock === edited && i === count - 1 ? [] : [selected[i]!];
      assert.deepEqual([...activity.at(2 * i + 1.5)], []);
      assert.deepEqual([...activity.at(2 * i + 1)], active);
      assert.deepEqual([...activity.at(2 * i + 0.5)], active);
      assert.deepEqual([...activity.at(2 * i)], [selected[i]!]);
    }
    assert.ok(visits <= statements.length + 3 * count, String(visits));
  }
});

test.each([{ type: "even", ramp: 0.25 }, { type: "eased" }] as const)(
  "an intervening contact reads the position and speed of the %s row",
  (pace) => {
    const { staging, seconds, numbers } = stateBodies({
      bodies: [
        { rig: createReachRig("arm", ["x", "y"], 1, 0), fixed: true },
        { rig: createReachRig("other", ["x"], 1, 0), fixed: true },
      ],
      instants: { start: 0, middle: 1, last: 2 },
      statements: [meetAt("grip", spanOf(atMoment("start"), atMoment("middle")), onBody("arm"), onBody("other")), {
        type: "keys", id: "row", body: "arm", rank: 0, pace,
        keys: [
          { at: atMoment("start"), values: [{ of: "h0", value: 0 }] },
          { at: atMoment("middle"), values: [{ of: "h1", value: 9 }] },
          { at: atMoment("last"), values: [{ of: "h0", value: 35 }] },
        ],
      }],
    });
    const resolved = staging.statements[numbers.get("row")!]!;
    assert.ok(resolved.statement.type === "keys");
    const row = prepareKeyed(resolved, seconds);
    assert.equal(row.has(0.5), false);
    assert.equal(row.has(0.5, true), true);
    const activity = prepareActivity(staging, seconds);
    assert.ok(activity.at(0.5).includes(numbers.get("row")!));
    assert.ok(!activity.at(1.5).includes(numbers.get("row")!));
    assert.deepEqual([...row.waiting(0.5)], [0, 1]);
    const mid = row.read(1);
    assert.deepEqual([...row.read(1, "measure")], [[1, { value: 9, rate: null }]]);
    assert.deepEqual(mid.get(1), { value: 9, rate: null });
    assert.ok(Math.abs(mid.get(0)!.value! - 17.5) < 1e-12);
    if (pace.type === "even") assert.ok(Math.abs(mid.get(0)!.rate! - 20) < 1e-12);
    else assert.ok(mid.get(0)!.rate! > 25);
    for (const side of ["left", "right"] as const) {
      const measured = askKeys(resolved, resolved.statement, seconds, 1, side, "measure");
      assert.deepEqual(measured.map(({ use }) => use.coordinates[0]), [1]);
      const read = askKeys(resolved, resolved.statement, seconds, 1, side);
      assert.equal(read.length, 2);
      const active = read.find(({ use }) => use.coordinates[0] === 0)!.asked;
      assert.equal(active.least, mid.get(0)!.value);
      assert.equal(active.leastRate, mid.get(0)!.rate);
    }
    assert.equal(row.has(2.01), false);
  },
);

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
