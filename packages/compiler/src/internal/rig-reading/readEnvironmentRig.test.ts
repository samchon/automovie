import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { box } from "../test/box";
import { cubeModel } from "../test/saloonRooms";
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
  const collisionWorld = vi.fn(environment.collisionWorld);
  const asked = { ...environment, compile, collisionWorld, anchors: environment.anchors };
  // The drawing has no physics. Its nonempty placement list still produces
  // an empty obstacle table, distinct from a rig made without placements.
  const drawing = readEnvironmentRig({ environment: asked }, { target: "environment", id: "yard" });
  assert.ok(drawing.success);
  assert.equal(compile.mock.calls.length, 1);
  assert.equal(compile.mock.results[0]!.value.value.placements.length, count);
  assert.deepEqual(drawing.value.obstacles, []);
  compile.mockClear();
  collisionWorld.mockClear();
  assert.ok(compiler.replace([{
    type: "environment", id: "yard", entries: [],
    space: {
      type: "space", id: "store",
      places: Array.from({ length: count }, (_, i) => ({
        name: "bin" + i,
        frame: { xyz: [i, 0, 0] as const, xyzw: [0, 0, 0, 1] as const },
        use: cubeModel("bin", 0.2).root,
      })),
    },
  }]).success);
  const result = readEnvironmentRig({ environment: asked }, { target: "environment", id: "yard" });
  assert.ok(result.success, JSON.stringify(result.success ? [] : result.errors));
  assert.equal(compile.mock.calls.length, 1);
  assert.equal(collisionWorld.mock.calls.length, 1);
  const source = compile.mock.results[0]!.value.value;
  assert.equal(collisionWorld.mock.calls[0]![0], source);
  assert.equal(source.placements.length, count);
  const anchored = collisionWorld.mock.results[0]!.value.value.anchored;
  assert.equal(anchored.length, count);
  assert.equal(result.value.obstacles?.length, count);
  const seen = new Set<string>();
  for (const [i, { entryId }] of anchored.entries()) {
    const owner = source.placements.find((row: { id: string }) => row.id === entryId);
    assert.ok(owner);
    seen.add(owner.id);
    assert.equal(result.value.obstacles![i]?.path, owner.path);
    assert.equal(result.value.obstacles![i]?.iterations, owner.iterations);
  }
  assert.equal(seen.size, count);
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
