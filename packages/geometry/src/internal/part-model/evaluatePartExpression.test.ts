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

test("a shared operand is computed once in a call, and the next call reads its new value", (): void => {
  type Expression = Parameters<typeof AutoMovieGeometryModel.evaluatePartExpression>[0];
  const doubled = (times: number, shared: boolean): Expression => {
    let node: Expression = { dimension: "width" };
    for (let i: number = 0; i < times; ++i)
      node = { operator: "+", left: node, right: shared ? node : structuredClone(node) };
    return node;
  };
  const read = (expression: Expression, width: number) => {
    let reads: number = 0;
    const values = new Proxy({ width }, {
      get: (target, key, self): unknown => {
        ++reads;
        return Reflect.get(target, key, self);
      },
    });
    const result = AutoMovieGeometryModel.evaluatePartExpression(expression, values, { width: "m" }, "m");
    return { value: result.value, reads };
  };
  for (const times of [6, 7]) {
    const [shared, apart] = [doubled(times, true), doubled(times, false)];
    for (const width of [0.5, 0.75, 0.5]) {
      const value: number = width * 2 ** times;
      assert.deepEqual(read(shared, width), { value, reads: 1 });
      assert.deepEqual(read(apart, width), { value, reads: 2 ** times });
    }
  }
});

test("an ordered choice takes the value at a rank of its keys, and reads the values that it leaves too", (): void => {
  const values = { a: 2, b: 1, c: 2, x: 10, y: 20, z: 30 };
  const units = { a: "m", b: "m", c: "m", x: "kg", y: "kg", z: "kg" };
  const at = (index: number, last: string = "z") =>
    AutoMovieGeometryModel.evaluatePartExpression({
      function: "ordered",
      by: [{ dimension: "a" }, { dimension: "b" }, { dimension: "c" }],
      values: [{ dimension: "x" }, { dimension: "y" }, { dimension: last }],
      index,
    }, values, units, "kg");
  // The keys rise as b, a, c, since a stands before c and equals it.
  assert.deepEqual([at(0), at(1), at(2)].map(({ value }) => value), [20, 10, 30]);
  for (const refused of [at(3), at(-1), at(0.5), at(0, "c"), at(0, "none")]) {
    assert.ok(!refused.success && refused.value === null);
    assert.deepEqual(refused.errors.map(({ producer, kind }) => [producer, kind]), [["model.bind", "range"]]);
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

test("a slot resolves value and unit together and asks the filling only for absent names", () => {
  const amount = { dimension: "amount" };
  const asked: string[] = [];
  const read = (values: Record<string, number>, units: Record<string, string>) =>
    AutoMovieGeometryModel.evaluatePartExpression(amount, values, units, "m", (name) => {
      asked.push(name);
      return { value: 0.3, unit: "m" };
    });
  assert.deepEqual(read({ amount: 0.1 }, { amount: "m" }), { success: true, value: 0.1 });
  for (const result of [read({}, { amount: "m" }), read({ amount: 0.1 }, { amount: "kg" })]) {
    assert.ok(!result.success);
    assert.equal(result.value, null);
    assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, segments]), [["range", []]]);
  }
  assert.deepEqual([...asked], []);
  assert.deepEqual(read({}, {}), { success: true, value: 0.3 });
  assert.deepEqual([...asked], ["amount"]);
  const total = AutoMovieGeometryModel.evaluatePartExpression(
    { operator: "+", left: amount, right: { dimension: "__proto__" } },
    { amount: 0.1 }, { amount: "m" }, "m", (name) => {
      asked.push(name);
      return { value: 0.2, unit: "m" };
    });
  assert.deepEqual(total, { success: true, value: 0.1 + 0.2 });
  assert.deepEqual(asked, ["amount", "__proto__"]);
});
