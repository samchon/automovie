import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartSpace } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieEnvironmentCourt, AutoMovieEnvironmentSpine, AutoMovieEnvironmentStack } from "../../../index";
import { createWorkCounter } from "../place-changes/createWorkCounter";
import { plainBox } from "../place-changes/plainBox";

const frame = (x: number) => ({ xyz: [x, 0, 0], xyzw: [0, 0, 0, 1] }) as const;
const cell: IAutoMoviePartSpace = {
  type: "space", id: "compartment",
  places: [{ name: "lamp", frame: frame(0), use: { part: plainBox([0.2, 0.2, 0.2]) } }],
};

test("holds the middle while the surrounding stacks change by key", () => {
  using compiler = new AutoMovieCompiler();
  for (const keys of [["north", "east", "south", "west"], ["west", "north", "east"]]) {
    const stack = AutoMovieEnvironmentStack.compose({
      id: "tower", cells: { space: cell, name: "floor", keys: ["base", "upper"] },
      height: 3, links: [],
    });
    const space = AutoMovieEnvironmentCourt.compose({
      id: "square", radius: 5, cells: { space: stack, name: "tower", keys },
      middle: { name: "center", frame: frame(0), space: cell },
    });
    const result = compiler.environment.compile({ type: "environment", id: "court", entries: [], space });
    assert.ok(result.success, JSON.stringify(!result.success && result.errors));
    assert.equal(result.value.placements.length, 2 * keys.length + 1);
    for (const { path, frame: { position } } of result.value.placements) {
      if (path[0] === "center") {
        assert.deepEqual(position, { x: 0, y: 0, z: 0 });
        continue;
      }
      assert.ok(keys.includes(path[1]!));
      assert.ok(Math.abs(Math.hypot(position.x, position.z) - 5) < 0.0005);
      assert.equal(position.y, path[3] === "upper" ? 3 : 0);
    }
  }
});

test("a carried spine keeps the cells on the moving support in their own order", () => {
  using compiler = new AutoMovieCompiler();
  const compose = (keys: readonly string[]) => AutoMovieEnvironmentSpine.compose({
    id: "spine", cells: { name: "car", space: cell, keys },
    course: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 }] }, spacing: 3,
  });
  for (const keys of [["a", "b", "c"], ["c", "a"]]) {
    const result = compiler.environment.compile({
      type: "environment", id: "train", entries: [],
      space: {
        type: "space", id: "deck",
        places: [{ name: "platform", frame: frame(5), use: { part: plainBox([1, 1, 1]) } }],
        children: [{
          name: "line", space: compose(keys), ride: { part: ["platform"] },
          place: { on: ["platform"], offset: { x: 0, y: 1, z: 0 } },
        }],
      },
    });
    assert.ok(result.success, JSON.stringify(!result.success && result.errors));
    const lamps = result.value.placements.filter(({ path }) => path[0] === "line");
    assert.deepEqual(lamps.map(({ path }) => path[2]), keys);
    assert.deepEqual(lamps.map(({ frame }) => frame.position.x), keys.map(() => 5));
    assert.deepEqual(lamps.map(({ frame }) => frame.position.z), keys.length === 3 ? [0, 3, 6] : [0, 3]);
  }
});

test("a turned stack shares one level and the same local rise at five and ten levels", () => {
  const counted = createWorkCounter();
  using compiler = counted.compiler;
  assert.ok(compiler.parts.replace([{
    type: "part-model", id: "lamp", root: cell.places[0]!.use,
  }]).success);
  const level: IAutoMoviePartSpace = {
    ...cell,
    places: [{
      name: "lamp", frame: frame(0),
      use: { part: { type: "reference", target: "part-model", id: "lamp" } },
    }],
  };
  for (const count of [5, 10]) {
    const keys = Array.from({ length: count }, (_, i) => "floor-" + i);
    const stack = AutoMovieEnvironmentStack.compose({
      id: "tower", cells: { name: "level", space: level, keys }, height: 3, links: [],
    });
    const result = compiler.environment.compile({
      type: "environment", id: "turned", entries: [],
      space: {
        type: "space", id: "set", places: [],
        children: [{ name: "tower", space: stack, frame: { xyz: [0, 0, 0], xyzw: [0, 0, 1, 0] } }],
      },
    });
    assert.ok(result.success, JSON.stringify(!result.success && result.errors));
    assert.equal(result.value.placements.length, count);
    assert.equal(result.value.placements.at(-1)!.frame.position.y, count === 5 ? -12 : -27);
    assert.deepEqual(result.value.placements.map(({ path }) => path[2]), keys);
    const runs = counted.take("partModel.");
    assert.equal(runs["partModel.compile"] ?? 0, count === 5 ? 1 : 0);
    assert.equal(runs["partModel.space"], 1);
  }
});
