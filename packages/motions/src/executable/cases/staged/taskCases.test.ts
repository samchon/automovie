import assert from "node:assert/strict";
import { test } from "vitest";

import { taskCases } from "./taskCases";

test("task-wrap-bandage declares the roll, wearer, and winding path statements", (): void => {
  const row = taskCases().find(({ name }) => name === "task-wrap-bandage");
  assert.ok(row);
  const stage = row.stage("f-average");
  assert.ok(stage.bodies.some(({ id }) => id === "b"));
  assert.ok(stage.bodies.some(({ id }) => id === "roll"));
  assert.ok(stage.statements.some(({ id }) => id === "works"));
});
