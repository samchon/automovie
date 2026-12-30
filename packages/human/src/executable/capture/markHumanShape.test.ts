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

test("final boundary marks keep the actual physical rows on opposing lip sheets", () => {
  const mesh = {
    positions: Float64Array.of(1, 2, -3, 2, 3, 1, 2, 3, 1, 3, 4, 4),
    boundaries: {
      "lip.upper": Int32Array.of(0, 1, 3), "lip.lower": Int32Array.of(0, 2, 3),
      "lid.front.right": Int32Array.of(0, 1, 3),
      "index.web.right": Int32Array.of(0, 1, 3),
      "ring.bank.first": Int32Array.of(0, 1, 3),
    },
    openBoundaries: new Set(["lip.upper", "lip.lower", "index.web.right", "ring.bank.first"]),
  };
  const select = (wanted: string) => markHumanShape([], {}, (kind) => kind === wanted, mesh);
  const curves = select("boundary");
  assert.equal(curves.count, 0);
  assert.equal(curves.marks.length, 5);
  for (const mark of curves.marks) {
    assert.ok(mark.shape.type === "polyline");
    assert.equal(mark.shape.closed, mark.path === "lid.front.right");
    assert.deepEqual(mark.shape.points, [3, 2, 1, -1, 3, 2, -4, 4, 3]);
  }
  const points = select("boundary/point").marks;
  assert.equal(points[1]!.path, "lip.upper/1/1");
  assert.equal(points[4]!.path, "lip.lower/1/2");
  assert.deepEqual(points[1]!.shape, points[4]!.shape);
  mesh.boundaries["lip.upper"][1] = -1;
  assert.deepEqual(select("sketch").marks, []);
  assert.throws(() => select("boundary"), /Missing physical row/u);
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
