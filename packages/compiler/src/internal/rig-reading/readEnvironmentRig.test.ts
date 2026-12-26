import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { readEnvironmentRig } from "./readEnvironmentRig";

test("the solids and the anchors of an environment are read from one compilation", (): void => {
  const compiler = new AutoMovieCompiler();
  try {
    assert.ok(compiler.replace([{ type: "environment", id: "yard", seed: 1, entries: [] }]).success);
    const { environment } = compiler;
    const asked = {
      ...environment,
      compile: vi.fn(environment.compile),
      collisionWorld: vi.fn(environment.collisionWorld),
      anchors: vi.fn(environment.anchors),
    };
    assert.ok(readEnvironmentRig({ environment: asked }, { target: "environment", id: "yard" }).success);
    const [compiled, ...further] = asked.compile.mock.results;
    assert.deepEqual(further, []);
    for (const { mock } of [asked.collisionWorld, asked.anchors])
      assert.deepEqual(mock.calls.map(([key]) => key === compiled?.value.value), [true]);

    asked.collisionWorld.mockClear();
    const absent = readEnvironmentRig({ environment: asked }, { target: "environment", id: "field" });
    assert.ok(!absent.success);
    assert.deepEqual([absent.errors.length, asked.collisionWorld.mock.calls], [1, []]);
  } finally {
    compiler.close();
  }
});
