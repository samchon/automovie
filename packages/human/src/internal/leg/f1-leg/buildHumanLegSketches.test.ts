import assert from "node:assert/strict";
import { test } from "vitest";

import { editHumanJointSketches } from "../../conic/measured-section/editHumanJointSketches";
import type { HumanLegSketch } from "./HumanLegSketch";
import { buildHumanLegSketches } from "./buildHumanLegSketches";

test("a knee sketch moves a tangent contact and one arc without moving its calipers", () => {
  function row(datum: HumanLegSketch[0], offset: number): HumanLegSketch {
    return [
      datum, offset, [10, 0], [0, 8], [-10, 0], [0, -8],
      [0.4, 0.5, 0.5], [0.4, 0.5, 0.5], [0.4, 0.5, 0.5], [0.4, 0.5, 0.5],
    ];
  }
  const original = [row("hip", 5), row("knee", -2), row("ankle", 2), row("ball", 1)];
  const contact = [10, 1.5];
  const edit: unknown[] = [...original[1]!];
  edit[2] = contact;
  edit[6] = [0.45, 0.5, 0.5];
  const rows = editHumanJointSketches(original, [edit], "hip");
  contact[1] = 3;
  const wall = buildHumanLegSketches(rows, {
    centres: [[0, 0, 0], [0, -20, 0], [0, -40, 0], [20, -40, 0], [30, -40, 0]],
    halves: [1, 2, 1],
  });
  assert.equal(wall.knots[1], 18);
  assert.deepEqual(wall.values.slice(0, 3).map((field) => field[1]), [10, 1.5, 0.45]);
  assert.equal(original[1]![2][1], 0);
  assert.equal(rows[0], original[0]);
  assert.equal(rows[3], original[3]);
  for (const invalid of [[edit, edit], [row("hip", 5)], [row("ball", 2)]])
    assert.throws(() => editHumanJointSketches(original, invalid, "hip"));
});
