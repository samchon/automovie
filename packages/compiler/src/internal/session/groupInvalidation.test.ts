import type { IAutoMovieModelDeclaration, IAutoMoviePartModel } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { box } from "../test/box";

const count = { name: "members", value: 1, least: 1, reason: "One member." };

test.each([0, Infinity])("grouped mass follows the active budget at capacity %s", (capacity) => {
  const target = { target: "part-model", id: "load" } as const;
  const declaration = (totalKg: number, duplicate = false): IAutoMoviePartModel => ({
    type: "part-model", id: target.id,
    root: { part: {
      type: "assembly", base: "weight", joins: {},
      uses: { weight: { part: {
        type: "leaf", ports: {},
        element: {
          shape: { type: "box", width: 1, height: 1, depth: 1 },
          weight: { type: "allocated", share: 1 }, color: "#808080", roughness: 0.5,
        },
      } } },
      groups: [{ index: "i", count, atFirst: { totalKg }, ...(duplicate && { atLast: { totalKg } }) }],
    } },
  });
  using session = new AutoMovieCompiler({ capacity });
  assert.ok(session.add(declaration(3)).success);
  const ask = () => session.model.product(target, { type: "masses" });
  const initial = ask();
  assert.ok(initial.success);
  assert.deepEqual(Object.values(initial.value), [3]);
  const pin = session.pin();
  try {
    for (const [kg, duplicate] of [[5, false], [5, true], [5, false], [3, false]] as const) {
      const next = declaration(kg, duplicate);
      using fresh = new AutoMovieCompiler({ capacity: 0 });
      assert.ok(fresh.add(structuredClone(next)).success);
      assert.ok(session.update(next).success);
      const result = ask();
      assert.deepEqual(result, fresh.model.product(target, { type: "masses" }));
      assert.deepEqual(ask(), result);
      if (duplicate) {
        assert.ok(!result.success);
        assert.ok(result.errors.some((error) => error.kind === "duplicate" && error.segments.at(-1) === "totalKg"));
      } else {
        assert.ok(result.success);
        assert.deepEqual(Object.values(result.value), [kg]);
      }
      assert.deepEqual(pin.model.product(target, { type: "masses" }), initial);
    }
  } finally {
    pin.release();
  }
});

function cord(id: string, endpoint = { x: 2, y: 1, z: 0 }) {
  return {
    id, color: "#808080", roughness: 0.5, radius: 0.01,
    from: { part: null, offset: { x: 0, y: 1, z: 0 } },
    to: { part: null, offset: endpoint },
  };
}

test.each([0, Infinity])("nested group selection tracks the shared count at capacity %s", (capacity) => {
  const peer = { least: 1, value: 2 };
  const model = (threshold: number): IAutoMovieModelDeclaration => ({
    ...box(), groups: [{
      index: "row", count: { ...count, value: 3 }, each: { groups: [{
        index: "col", enabled: { operator: ">", left: { dimension: "{row}" }, right: threshold },
        count: { ...count, name: "columns", value: 2, budget: { total: 4, peer } },
        each: { lines: [cord("cord{row.reverse}-{col}")] },
      }] },
    }],
  });
  using session = new AutoMovieCompiler({ capacity });
  const original = model(0);
  const read = (compiler: AutoMovieCompiler) => compiler.model.product(original.id, { type: "lines" });
  assert.ok(session.add(original).success);
  const initial = read(session);
  assert.ok(initial.success);
  const both = ["cord1-0", "cord1-1", "cord0-0", "cord0-1"];
  assert.deepEqual(initial.value.map(({ id }) => id), both);
  for (const [reserved, threshold, ids] of [
    [3, 0, null], [3, 2, []], [3, 1, null], [2, 1, ["cord0-0", "cord0-1"]], [2, 0, both],
  ] as const) {
    const before = read(session);
    peer.value = reserved;
    assert.deepEqual(read(session), before);
    const next = model(threshold);
    using fresh = new AutoMovieCompiler({ capacity: 0 });
    assert.ok(fresh.add(structuredClone(next)).success);
    assert.ok(session.update(next).success);
    const result = read(session);
    assert.deepEqual(result, read(fresh));
    if (ids === null) {
      assert.ok(!result.success);
      assert.equal(result.errors.filter(({ kind, segments }) =>
        kind === "range" && segments.at(-1) === "columns").length, 1);
    } else {
      assert.ok(result.success);
      assert.deepEqual(result.value.map(({ id }) => id), ids);
    }
  }
  assert.deepEqual(read(session), initial);
});

test.each([0, Infinity])("grouped line endpoints and missing bend targets invalidate at capacity %s", (capacity) => {
  const endpoint = { x: 2, y: 1, z: 0 };
  const line = cord("cord", endpoint);
  const model = (missing?: string): IAutoMovieModelDeclaration => ({
    ...box(), groups: [{ index: "i", count, each: {
      lines: [line], ...(missing && { bendCarries: { [missing]: ["shape"] } }),
    } }],
  });
  using session = new AutoMovieCompiler({ capacity });
  const original = model();
  assert.ok(session.add(original).success);
  const read = () => session.model.product(original.id, { type: "lines" });
  const initial = read();
  assert.ok(initial.success);
  assert.deepEqual(initial.value.map(({ id }) => id), ["cord"]);
  const pin = session.pin();
  try {
    endpoint.x = 3;
    assert.deepEqual(read(), initial);
    for (const missing of [undefined, "missing-a", "missing-b", undefined]) {
      const changed = model(missing);
      assert.ok(session.update(changed).success);
      using fresh = new AutoMovieCompiler({ capacity: 0 });
      assert.ok(fresh.add(structuredClone(changed)).success);
      const result = read();
      assert.deepEqual(result, fresh.model.product(original.id, { type: "lines" }));
      if (missing) {
        assert.ok(!result.success);
        assert.ok(result.errors.some((error) => error.kind === "reference" && error.segments.at(-1) === missing));
      } else {
        assert.ok(result.success);
        assert.notDeepEqual(result.value, initial.value);
        using explicit = new AutoMovieCompiler({ capacity: 0 });
        assert.ok(explicit.add({ ...box(), lines: [line] }).success);
        assert.deepEqual(result, explicit.model.product(original.id, { type: "lines" }));
      }
      assert.deepEqual(pin.model.product(original.id, { type: "lines" }), initial);
    }
    endpoint.x = 2;
    assert.ok(session.update(original).success);
    assert.deepEqual(read(), initial);
  } finally {
    pin.release();
  }
});
