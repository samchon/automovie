import type { IAutoMovieMark } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { markHumanShape } from "./markHumanShape";

test("section marks distinguish a reflected occurrence from a measured right side", (): void => {
  const { marks, count } = markHumanShape(
    ["arm", "arm.right", "ear", "ear.right"],
    {
      arm: { rows: [[[125, 1000, -250], [250, 1000, -125]]] },
      ear: { rows: [[[125, 1500, 0]]] },
      "ear.right": { rows: [[[250, 1750, 125]]] },
    },
  );
  function compare(path: string, expected: readonly number[]): void {
    const mark: IAutoMovieMark | undefined = marks.find((entry) => entry.path === path);
    assert.ok(mark && (mark.shape.type === "points" || mark.shape.type === "polyline"));
    const actual: number[] = Array.from(mark.shape.points);
    assert.equal(actual.length, expected.length);
    // The integer inputs and their quotients in metres are exactly representable.
    for (let i: number = 0; i < actual.length; ++i)
      assert.ok(Math.abs(actual[i]! - expected[i]!) <= 0, `${path} coordinate ${i}`);
  }
  assert.equal(count, 6);
  compare("arm.right/0", [-0.125, 1, -0.25, -0.25, 1, -0.125]);
  compare("arm/0/1", [0.25, 1, -0.125]);
  compare("ear/0/0", [0.125, 1.5, 0]);
  compare("ear.right/0/0", [-0.25, 1.75, 0.125]);
});

test("only capped lofts have end controls and every section closes exactly once", (): void => {
  const sections = {
    arm: {
      rows: [[[125, 500, 0], [250, 500, 0], [125, 500, 125]]],
      start: [125, 250, 0], end: [125, 750, 0],
    },
    ring: { rows: [[[125, 250, 0], [250, 250, 0], [125, 250, 125]]] },
  } satisfies Parameters<typeof markHumanShape>[1];
  const parts = ["arm.right", "ring"];
  const controls = markHumanShape(parts, sections, (kind) => kind === "sketch/point");
  assert.equal(controls.count, 8);
  assert.equal(controls.marks.length, 8);
  for (const [end, y] of [["start", 0.25], ["end", 0.75]] as const) {
    const mark = controls.marks.find(({ path }) => path === `arm.right/${end}`);
    assert.ok(mark?.shape.type === "points");
    assert.deepEqual(Array.from(mark.shape.points), [-0.125, y, 0]);
    assert.ok(!controls.marks.some(({ path }) => path === `ring/${end}`));
  }
  const curves = markHumanShape(parts, sections, (kind) => kind === "sketch");
  assert.equal(curves.marks.length, 2);
  for (const { shape } of curves.marks) {
    assert.ok(shape.type === "polyline" && shape.closed);
    assert.equal(shape.points.length, 9);
  }
  assert.deepEqual(markHumanShape(parts, sections, () => false), { count: 8, marks: [] });
  assert.throws(() => markHumanShape(["ear.right"], sections), /Missing sketch for ear.right/u);
});
