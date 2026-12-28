import { AutoMovieKinematicsRigMaking } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { box } from "../test/box";
import { readEnvironmentRig } from "./readEnvironmentRig";

test.each([2, 4])("forwards %i placements from the same compilation as the environment solids", (count) => {
  using compiler = new AutoMovieCompiler();
  assert.ok(compiler.replace([box(), {
    type: "environment", id: "yard",
    entries: Array.from({ length: count }, (_, i) => ({
      type: "place" as const, id: String(i),
      place: { offset: { x: 5 * i, y: 0, z: 0 } },
      content: { type: "object" as const, model: { type: "reference" as const, target: "model" as const, id: "box" } },
    })),
  }]).success);
  const { environment } = compiler;
  const compile = vi.fn(environment.compile);
  const make = vi.spyOn(AutoMovieKinematicsRigMaking, "environment");
  try {
    const asked = {
      ...environment,
      compile,
      collisionWorld: environment.collisionWorld,
      anchors: environment.anchors,
    };
    const result = readEnvironmentRig({ environment: asked }, { target: "environment", id: "yard" });
    assert.ok(result.success, JSON.stringify(result.success ? [] : result.errors));
    assert.equal(compile.mock.calls.length, 1);
    assert.equal(make.mock.calls.length, 1);
    const source = compile.mock.results[0]!.value.value.placements;
    const args: readonly unknown[] = make.mock.calls[0]!;
    assert.equal(source.length, count);
    assert.equal(args[3], source);
  } finally {
    make.mockRestore();
  }
});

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
