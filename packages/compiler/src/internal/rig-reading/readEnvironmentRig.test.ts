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

test("forwards riding-place moving links into environment rig through direct staging admission (#8811)", (): void => {
  using compiler = new AutoMovieCompiler();
  assert.ok(compiler.replace([
    {
      type: "environment",
      id: "ferry-env",
      entries: [],
      space: {
        type: "space",
        id: "harbor",
        places: [
          {
            name: "hull",
            frame: { xyz: [2, 0, 0], xyzw: [0, 0, 0, 1] },
            use: cubeModel("hull", 1).root,
          },
        ],
        children: [
          {
            name: "deck",
            frame: { xyz: [3, 1, 0], xyzw: [0, 0, 0, 1] },
            ride: { part: ["hull"] },
            space: {
              type: "space",
              id: "deck-space",
              places: [
                {
                  name: "crate",
                  frame: { xyz: [0, 0.5, 0], xyzw: [0, 0, 0, 1] },
                  use: cubeModel("crate", 0.2).root,
                },
              ],
            },
          },
        ],
      },
    },
    {
      type: "staging",
      id: "direct-ferry",
      tolerance: { distance: 0.005, angle: 1, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: null,
      bodies: [
        {
          id: "world",
          rig: { type: "reference", target: "environment", id: "ferry-env" },
          start: {
            in: { type: "world" },
            place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          },
          fixed: true,
        },
      ],
      statements: [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        { type: "instant", id: "end", at: { type: "second", second: 1 } },
      ],
      end: { type: "instant", id: "end" },
    },
  ]).success);

  const compiled = compiler.staging.compile({ staging: "direct-ferry" });
  assert.ok(compiled.success, JSON.stringify(compiled.success ? null : compiled.errors));
  const worldBody = compiled.value.motion.bodies.find((b) => b.id === "world");
  assert.ok(worldBody !== undefined);
  // Environment rig includes both the static ground link and the riding child link for "deck".
  assert.ok(
    worldBody.rig.links.length >= 2,
    `expected riding-place link on environment rig, got links=${JSON.stringify(worldBody.rig.links.map((l) => l.id))}`,
  );
});
