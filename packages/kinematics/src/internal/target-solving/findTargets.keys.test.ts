import assert from "node:assert/strict";
import { test } from "vitest";

import { activeAt } from "../frame-moving/activeAt";
import type { ITimed } from "../leg-solving/ITimed";
import { layBase } from "../root-carrying/layBase";
import { prepareSolvePlan } from "../solve-order/prepareSolvePlan";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { findTargets } from "./findTargets";
import { nearTarget } from "./nearTarget";
import { solveSecond } from "./solveSecond";

function arm(count: number, keyed: boolean): ITimed {
  const marks = Array.from({ length: count }, (_, i) => momentAt(`beat${i}`, i + 1));
  return timeStaging({
    ...TRIAL_SETTING, id: "arm", end: atMoment("end"),
    bodies: [placeBody("arm", createReachRig("arm", ["x", "y"], 1, 0), {}, true)],
    statements: [
      momentAt("begin", 0), ...marks, momentAt("end", count + 1),
      {
        type: "keys", id: "bend", body: "arm", rank: 0,
        pace: keyed ? { type: "keyed" } : { type: "eased", peak: 0.5 },
        keys: marks.map(({ id }, i) => ({ at: atMoment(id), values: [{ of: `h${i % 2}`, value: i }] })),
      },
    ],
  });
}

/** Count the actual source rows read after resolution and scheduling. */
function observe(timed: ITimed, visit: () => void): ITimed {
  const statements = timed.staging.statements.map((resolved) => {
    const { statement } = resolved;
    if (statement.type !== "keys") return resolved;
    const keys = statement.keys.map(({ at, values }) => ({
      at,
      get values() {
        visit();
        return values;
      },
    }));
    return { ...resolved, statement: { ...statement, keys } };
  });
  return { ...timed, staging: { ...timed.staging, statements } };
}

test("target discovery reads each key once per step and opens only the coordinates wanted there", (): void => {
  for (const count of [16, 32])
    for (const keyed of [false, true]) {
      let visits: number = 0;
      const timed = observe(arm(count, keyed), () => { ++visits; });
      const targets = timed.steps.flatMap((_, step) => findTargets(timed, step));
      assert.deepEqual(targets.map(({ second }) => second), Array.from({ length: count }, (_, i) => i + 1));
      assert.equal(visits, timed.steps.length * count);
      for (const [i, target] of targets.entries()) {
        const expected = keyed && i > 0 && i < count - 1 ? [0, 1] : [i % 2];
        assert.deepEqual(target.open.map(({ coordinates }) => [...coordinates]), [expected]);
      }
    }
});

test("the starting pose reads a keyed row once for the written and interpolated hinges together", (): void => {
  for (const count of [16, 32]) {
    const input = arm(count, true);
    const { pieces } = acceptStaged(layBase(input));
    const target = input.steps.flatMap((_, step) => findTargets(input, step)).find(({ second }) => second === 2);
    assert.ok(target);
    let visits: number = 0;
    const timed = observe(input, () => { ++visits; });
    const pose = acceptStaged(nearTarget(timed, pieces, target, () => false, () => false, []));
    assert.equal(visits, count);
    const values = pose.bodies.find(({ body }) => body === 0)!.values;
    assert.equal(values[1], 1);
    assert.ok(values[0]! > 0 && values[0]! < 2);
    assert.deepEqual(pose, acceptStaged(nearTarget(input, pieces, target, () => false, () => false, [])));
  }
});

test("one span reads its keys once across solved seconds and replaces them with a new clock or declaration", (): void => {
  for (const count of [16, 32]) {
    const input = arm(count, false);
    const { pieces } = acceptStaged(layBase(input));
    let visits: number = 0;
    const timed = observe(input, () => { ++visits; });
    const { staging, schedule: { seconds }, passes } = timed;
    const plan = prepareSolvePlan((props) => passes.orderSolve(props));
    const index: number = staging.statements.findIndex(({ statement }) => statement.id === "bend");
    assert.ok(index >= 0);
    // Between eased keys the joints are free. No pose or interpolation needs the rows.
    for (let i: number = count - 1; i >= 0; --i) {
      const props = { unit: "gap", second: i + 0.5, pieces, open: [], stated: () => false, solved: [] };
      const knot = acceptStaged(solveSecond(timed, { ...props, plan }));
      assert.deepEqual(knot, acceptStaged(solveSecond(input, props)));
    }
    assert.equal(visits, count);
    assert.deepEqual(plan.active(staging, seconds, 1), Int32Array.of(index));
    const later = seconds.slice();
    later[staging.statements[index]!.moments[0]!] = 1.25;
    assert.deepEqual(plan.active(staging, later, 1), new Int32Array());
    assert.deepEqual(plan.active(staging, later, 1.25), Int32Array.of(index));
    assert.equal(visits, 2 * count);
    const edited = arm(count, true).staging;
    assert.deepEqual(plan.active(edited, later, 1.5), Int32Array.of(index));
    assert.deepEqual(plan.active(staging, later, 1.5), new Int32Array());
    assert.equal(visits, 3 * count);
    assert.deepEqual(plan.active(staging, seconds, 1), activeAt(input.staging, seconds, 1));
    assert.equal(visits, 4 * count);
  }
});
