import assert from "node:assert/strict";
import { test } from "vitest";

import type { HumanHandSketch } from "./HumanHandSketch";
import { buildHumanHandSketches } from "./buildHumanHandSketches";
import { editHumanHandSketches } from "./editHumanHandSketches";

test("joint names distinguish equal offsets and the edited wall keeps its other stations", () => {
  function section(name: string, distance: number, depth: number): HumanHandSketch {
    return [[name, distance], [depth, 0], [0, 5], [-5, 0], [0, -5], [0.4, 0.4, 0.4, 0.4]];
  }
  const source = [section("base", 1, 5), section("base", 3, 5), section("tip", 3, 5)];
  const edit = section("tip", 3, 5.47);
  const rows = editHumanHandSketches(source, [edit]);
  assert.equal(rows[1], source[1]);
  assert.deepEqual(rows[2], edit);
  assert.notEqual(rows[2]![1], edit[1]);
  const wall = (sections: HumanHandSketch[]) => buildHumanHandSketches(
    { centres: [[0, 0, 0], [20, 0, 0], [40, 0, 0]], halves: [0] },
    { rows: sections, indices: { base: 0, tip: 1 } },
  );
  const original = wall(source);
  const changed = wall(rows);
  assert.deepEqual(changed.knots, [1, 3, 23]);
  assert.notDeepEqual(changed.values, original.values);
  for (const [i, field] of changed.values.entries())
    assert.deepEqual(field.slice(0, 2), original.values[i]!.slice(0, 2));
  for (const input of [[], [source[0]], [edit, edit], [section("absent", 3, 6)], [[["tip", 3]]]])
    assert.throws(() => editHumanHandSketches(source, input));
});
