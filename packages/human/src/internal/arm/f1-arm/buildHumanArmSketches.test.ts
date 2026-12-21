import assert from "node:assert/strict";
import { test } from "vitest";

import type { HumanArmSketch } from "./HumanArmSketch";
import { buildHumanArmSketches } from "./buildHumanArmSketches";
import { editHumanArmSketches } from "./editHumanArmSketches";

function row(datum: HumanArmSketch[0], offset: number): HumanArmSketch {
  const arc = [0.4, 0.45, 0.5] as const;
  return [datum, offset, [12, 1], [1, 10], [-12, -1], [-1, -10], arc, arc, arc, arc];
}

test("the elbow and wrist carry their own contacts and arc pairs", () => {
  const original = [row("shoulder", 3), row("elbow", -5), row("wrist", -4)];
  const edit = [...original[1]!];
  edit[2] = [13, 1];
  edit[8] = [0.47, 0.44, 0.48];
  const rows = editHumanArmSketches(original, [edit]);
  const wall = buildHumanArmSketches(rows, {
    centres: [[0, 0, 0], [0, 10, 0], [10, 10, 0], [10, 20, 0]],
    halves: [1, 1],
  });
  const longer = buildHumanArmSketches(rows, {
    centres: [[0, 0, 0], [0, 10, 0], [10, 10, 0], [10, 30, 0]],
    halves: [1, 1],
  });
  assert.equal(wall.knots[0], 3);
  assert.deepEqual(longer.knots.slice(0, 2), wall.knots.slice(0, 2));
  assert.ok(Math.abs(longer.knots[2]! - wall.knots[2]! - 10) < 1e-12);
  assert.deepEqual(longer.values, wall.values);
  assert.deepEqual(wall.values[0], [12, 13, 12]);
  assert.deepEqual(wall.values[8], [0.4, 0.47, 0.4]);
  assert.equal(original[1]![2][0], 12);
  assert.equal(rows[0], original[0]);
  for (const bad of [[], [edit, edit], [original[0]], [row("wrist", 0)],
    [[...edit.slice(0, 9), [NaN, 0.4, 0.5]]]])
    assert.throws(() => editHumanArmSketches(original, bad));
});
