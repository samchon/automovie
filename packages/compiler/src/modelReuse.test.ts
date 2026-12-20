import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { test } from "vitest";

import { AutoMovieCompiler } from "./index";
import { box } from "./internal/test/box";
import { program } from "./internal/test/program";

function arrayModel(width: number): IAutoMovieModelDeclaration {
  return {
    ...box(),
    parts: Array.from({ length: 64 }, (_, i) => ({
      id: "part" + i,
      shape: { type: "box", width: i ? 1 : width, height: 2, depth: 3 },
    })),
  };
}

test("repeated extents and readers share the binding until a part changes", () => {
  const work: string[] = [];
  const compiler = new AutoMovieCompiler({ observe(event) {
    if (event.type !== "verify") work.push(event.type + "." + event.name);
  } });
  const fresh = new AutoMovieCompiler({ capacity: 0 });
  try {
    const input = arrayModel(2);
    assert.ok(compiler.add(input).success);
    assert.ok(fresh.add(input).success);
    const preparation = { tables: ["state"], sites: [] } as const;
    function read(source: AutoMovieCompiler) {
      const bounds = source.model.product("box", { type: "restExtent" });
      assert.ok(bounds.success);
      const reader = source.model.prepare("box", preparation);
      assert.ok(reader.success);
      return [bounds.value, reader.value.read({ type: "state", state: {} })];
    }
    const expected = read(fresh);
    assert.deepEqual(read(compiler), expected);
    assert.ok(compiler.add(program("unrelated")).success);
    work.length = 0;
    const start = performance.now();
    for (let i = 0; i < 20; ++i) assert.deepEqual(read(compiler), expected);
    const { rss, heapUsed } = process.memoryUsage();
    console.info({ warmMs: performance.now() - start, rss, heapUsed, calls: work.length, first: work.slice(0, 6) });
    const warm = work.slice();
    const lookup = { target: "model", id: "box" } as const;
    function material(source: AutoMovieCompiler) {
      return [
        source.model.product(lookup, { type: "dimensions" }),
        source.model.product(lookup, { type: "lines" }),
        source.model.product(lookup, { type: "affordances" }),
      ];
    }
    const tables = material(fresh);
    assert.ok(tables.every((table) => table.success));
    assert.deepEqual(material(compiler), tables);
    work.length = 0;
    const begin = performance.now();
    for (let i = 0; i < 20; ++i) assert.deepEqual(material(compiler), tables);
    console.info({ materialMs: performance.now() - begin, first: work.slice(0, 3) });
    const materialWork = work.slice();
    const next = arrayModel(4);
    assert.ok(compiler.update(next).success);
    assert.ok(fresh.update(next).success);
    const changed = read(compiler);
    assert.notDeepEqual(changed, expected);
    assert.deepEqual(changed, read(fresh));
    assert.deepEqual(material(compiler), material(fresh));
    assert.deepEqual(warm, Array.from({ length: 20 }, () => ["reuse.model.product", "reuse.model.bind"]).flat());
    assert.deepEqual(materialWork, Array(60).fill("reuse.model.product"));
  } finally {
    compiler.close();
    fresh.close();
  }
});

test("nested model errors follow source moves and recover when the missing part is published", () => {
  const executions: string[] = [];
  const compiler = new AutoMovieCompiler({ observe(event) {
    if (event.type === "execute") executions.push(event.name);
  } });
  const fresh = new AutoMovieCompiler({ capacity: 0 });
  function parent(line: number): IAutoMovieModelDeclaration {
    return {
      ...box(), id: "outer",
      parts: [{ id: "inner", shape: { type: "assembly", model: {
        type: "reference", target: "model", id: "box",
        location: { file: "use.ts", line, column: 1 },
      } } }],
    };
  }
  const extent = (source: AutoMovieCompiler) => source.model.product("outer", { type: "restExtent" });
  try {
    assert.ok(compiler.add(parent(1)).success);
    const missing = extent(compiler);
    assert.ok(!missing.success);
    executions.length = 0;
    assert.ok(compiler.update(parent(7)).success);
    assert.ok(fresh.add(parent(7)).success);
    const moved = extent(compiler);
    assert.ok(!moved.success);
    assert.notDeepEqual(moved.errors, missing.errors);
    assert.deepEqual(moved, extent(fresh));
    assert.deepEqual(executions, []);
    for (const source of [compiler, fresh]) assert.ok(source.add(box(3)).success);
    const original = extent(compiler);
    assert.ok(original.success);
    assert.deepEqual(original, extent(fresh));
    const snapshot = compiler.model.compile("outer");
    assert.ok(snapshot.success);
    for (const source of [compiler, fresh]) assert.ok(source.update(box(5)).success);
    const changed = extent(compiler);
    assert.ok(changed.success);
    assert.notDeepEqual(changed, original);
    assert.deepEqual(changed, extent(fresh));
    assert.deepEqual(compiler.model.product(snapshot.value, { type: "restExtent" }), original);
  } finally {
    compiler.close();
    fresh.close();
  }
});
