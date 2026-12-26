import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsSolveOrder } from "../../services/AutoMovieKinematicsSolveOrder";
import { stagingFinding } from "../finding-placing/stagingFinding";
import { PERSON_LIFTS_STAGING } from "../test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../test/acceptStaged";
import { timeStaging } from "../test/trial/timeStaging";
import { prepareSolvePlan } from "./prepareSolvePlan";

test("the order is shared only for consecutive equal inputs of the same span", (): void => {
  const { passes, staging, reads } = timeStaging({
    ...PERSON_LIFTS_STAGING,
    statements: PERSON_LIFTS_STAGING.statements.map((one) =>
      one.type === "relation" && one.id === "holds" ? { ...one, hold: {} } : one),
  });
  const number = (id: string): number => {
    const index = staging.statements.findIndex(({ statement }) => statement.id === id);
    assert.ok(index >= 0);
    return index;
  };
  const active = Int32Array.from(["left-stands", "right-stands", "holds"], number);
  const rows = Int32Array.of(active[0]!);
  const coordinates = Int32Array.of(0);
  const open = [
    { body: 1, root: true, coordinates },
    { body: 2, root: true, coordinates: new Int32Array(0) },
  ];
  type Request = AutoMovieKinematicsSolveOrder.IProps;
  const query: Request = { reads, staging, open, rows, active };
  const warning = stagingFinding({
    kind: "missing", segments: [], value: null, expected: "An order",
    severity: "warning", reason: "Trial diagnostic.", fix: "Check the trial inputs.",
  });
  let calls: number = 0;
  let reject: boolean = false;
  const plan = prepareSolvePlan((asked) => {
    ++calls;
    if (reject) return { success: false, value: null, errors: [{ ...warning, severity: "error" }] };
    return { ...passes.orderSolve(asked), warnings: [warning] };
  });
  const check = (asked: Request, count: number): void => {
    const answer = plan.order(asked);
    assert.deepEqual(answer, { ...passes.orderSolve(asked), warnings: [warning] });
    assert.equal(calls, count);
  };
  const leaders = plan.leaders(staging, active);
  check(query, 1);
  assert.deepEqual(acceptStaged(passes.orderSolve(query)).carried, [{ body: 2, statement: number("holds") }]);
  check({ ...query, active: active.slice(), open: open.map((one) => ({ ...one, coordinates: one.coordinates.slice() })),
    rows: rows.slice() }, 1);
  coordinates[0] = 1;
  check(query, 2);
  open[0]!.root = false;
  check(query, 3);
  rows[0] = number("holds");
  check(query, 4);
  assert.deepEqual(acceptStaged(passes.orderSolve(query)).carried, []);
  assert.equal(plan.leaders(staging, active.slice()), leaders);
  active[0] = number("high");
  assert.notEqual(plan.leaders(staging, active), leaders);
  check(query, 5);
  check({ ...query, reads: { ...reads } }, 6);
  check({ ...query, staging: { ...staging } }, 7);
  check(query, 8);
  reject = true;
  const another = { ...query, open: null };
  const failed = plan.order(another);
  assert.equal(failed.success, false);
  assert.deepEqual(failed.errors, [{ ...warning, severity: "error" }]);
  reject = false;
  check(another, 10);
  check(another, 10);
  check(query, 11);
});
