import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";

test("Use one unitless floor expression for course count span and mass", () => {
  const units = { width: "m", diameter: "m", pitch: "m", kg: "kg" };
  const count = { operator: "+", right: 1, left: { function: "floor", of: {
    operator: "/", left: { operator: "-", left: { dimension: "width" }, right: { dimension: "diameter" } },
    right: { dimension: "pitch" },
  } } } as const;
  for (const [width, expected] of [[8.999999999999998, 8], [9, 9], [9.000000000000002, 9], [0.5, 0], [1, 1], [9, 9]] as const) {
    const values = { width, diameter: 1, pitch: 1, kg: 2 };
    for (const [expression, unit, answer] of [
      [count, "", expected],
      [{ operator: "*", left: count, right: { dimension: "kg" } }, "kg", expected * 2],
      [{ operator: "*", left: { operator: "-", left: count, right: 1 }, right: { dimension: "pitch" } }, "m", expected - 1],
    ] as const) {
      const result = AutoMovieGeometryModel.evaluatePartExpression(expression, values, units, unit);
      assert.ok(result.success);
      assert.equal(result.value, answer);
    }
  }
  for (const expression of [count, { function: "floor", of: { dimension: "width" } }] as const) {
    const bad = AutoMovieGeometryModel.evaluatePartExpression(expression, { width: 5, diameter: 1, pitch: 0 }, units, "");
    assert.ok(!bad.success && bad.errors[0]!.kind === "range");
  }
});

test("evaluates an expression over bound values and tells what it cannot read", (): void => {
  const units = { width: "m", turn: "degrees" };
  const half = { operator: "*", left: { dimension: "width" }, right: 0.5 } as const;
  const read = AutoMovieGeometryModel.evaluatePartExpression(half, { width: 0.8 }, units, "m");
  assert.ok(read.success);
  assert.equal(read.value, 0.4);

  for (const [expression, unit] of [[{ dimension: "height" }, "m"], [{ dimension: "turn" }, "m"]] as const) {
    const refused = AutoMovieGeometryModel.evaluatePartExpression(expression, { width: 0.8, turn: 30 }, units, unit);
    assert.ok(!refused.success && refused.value === null);
    assert.deepEqual(refused.errors.map(({ producer, kind, segments }) => [producer, kind, segments]), [["model.bind", "range", []]]);
  }
});

test("tells a condition on an axis without a choice", (): void => {
  const told: (string | undefined)[] = [];
  const holds = (axis: string): boolean =>
    AutoMovieGeometryModel.holdsChoice({ body: "van" }, { axis, option: "van" }, (fault) => told.push(fault.axis));
  assert.deepEqual([holds("body"), holds("roof")], [true, false]);
  assert.deepEqual(told, ["roof"]);
});

test("resolves the laws and limits of a draw", (): void => {
  const drawn = AutoMovieGeometryModel.resolveDraw({
    family: "box",
    units: { width: "m", depth: "m" },
    fixed: { width: 0.4 },
    laws: { depth: { operator: "*", left: { dimension: "width" }, right: 2 } },
  });
  assert.ok(drawn.success);
  assert.deepEqual(drawn.value.dimensions, { width: 0.4, depth: 0.8 });
});
