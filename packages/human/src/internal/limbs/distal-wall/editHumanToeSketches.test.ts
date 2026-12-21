import assert from "node:assert/strict";
import { test } from "vitest";

import type { HumanToeSketch } from "./HumanToeSketch";
import { editHumanToeSketches } from "./editHumanToeSketches";

test("toe edits retain the web and copy each contact and shoulder independently", () => {
  const rows: HumanToeSketch[] = [-3, 2, 6].map((mm) => [
    mm, [5, 0], [0, 4], [-6, 0], [0, -4], [0.4, 0.4, 0.4, 0.4],
  ]);
  const contact = [5, 1.1];
  const shoulders = [0.45, 0.4, 0.4, 0.4];
  const edit = [2, contact, [0, 4], [-6, 0], [0, -4], shoulders];
  const result = editHumanToeSketches(rows, [edit]);
  contact[1] = 2;
  shoulders[0] = 0.5;
  assert.equal(result[1]![1][1], 1.1);
  assert.equal(result[1]![5][0], 0.45);
  assert.equal(result[0], rows[0]);
  assert.equal(result[2], rows[2]);
  for (const bad of [
    [], [rows[0]], [edit, edit], [[3, ...edit.slice(1)]], [[...edit, shoulders]],
    [[2, [5, NaN], ...edit.slice(2)]], [[...edit.slice(0, 5), [0.4, 0.4, 1, 0.4]]],
  ]) assert.throws(() => editHumanToeSketches(rows, bad));
});

test("split toe arcs retain four medians and eight shoulders", () => {
  const rows: HumanToeSketch[] = [-1, 3].map((mm) => [
    mm, [5, 0], [0, 4], [-6, 0], [0, -4],
    [0.4, 0.41, 0.42, 0.43, 0.44, 0.45, 0.46, 0.47], [0.48, 0.49, 0.5, 0.51],
  ]);
  const edit = [...rows[1]!.slice(0, 6), [0.42, 0.4, 0.41, 0.43]];
  assert.deepEqual(editHumanToeSketches(rows, [edit])[1], edit);
  assert.throws(() => editHumanToeSketches(rows, [edit.slice(0, 6)]));
});
