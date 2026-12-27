import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanSkinSketch } from "../../profile-loft/IHumanSkinSketch";
import { readHumanOutlineSupport } from "./readHumanOutlineSupport";

test("the leading outline crosses from a descending thigh to a rising trunk at a shared row", () => {
  const trunk: Pick<IHumanSkinSketch, "rows"> = { rows: [
    [[8, 0, 1], [-9, 0, 2]], [[10, 10, 3], [-11, 10, 4]], [[14, 20, 5], [-15, 20, 6]],
  ] };
  const leg: Pick<IHumanSkinSketch, "rows"> = { rows: [[[8, 20, 0]], [[12, 0, 0]]] };
  const at = (height: number, right: boolean = false) => readHumanOutlineSupport({ trunk, leg }, height, 0, right);
  assert.deepEqual(at(5).map(({ owner }) => owner), ["leg", "trunk"]);
  assert.deepEqual(at(10).map(({ owner, row }) => [owner, row]), [["trunk", 1], ["leg", 1]]);
  const [first, next] = at(15, true);
  assert.ok(first && next && first.column === 1 && first.row === 2);
  assert.ok(Math.abs(first.reach - 13) < 1e-9 && Math.abs(next.reach - 9) < 1e-9);
  assert.deepEqual(at(21), []);
});

test("front support on the 42 columns can change between cuts above the thigh tape", () => {
  const heights = [835, 770, 746];
  const leg = { rows: heights.map((y, i) => Array.from({ length: 42 }, (_, j): [number, number, number] =>
    [j, y, j === 10 ? [114, 110, 84][i]! : j === 11 ? [108, 107, 96][i]! : 0])) };
  const cuts = [756, 766, 776].map((y) => readHumanOutlineSupport({ leg }, y, 90));
  assert.deepEqual(cuts.map(([winner]) => [winner!.row, winner!.column]), [[2, 11], [2, 10], [1, 10]]);
  const [low, middle, high] = cuts.map(([winner]) => winner!.reach);
  assert.ok(Math.abs(low! - (96 + 11 * 10 / 24)) < 1e-9);
  assert.ok(Math.abs(middle! - (84 + 26 * 20 / 24)) < 1e-9);
  assert.ok(Math.abs(high! - (110 + 4 * 6 / 65)) < 1e-9);
});
