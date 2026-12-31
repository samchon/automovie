import type { IAutoMovieShot } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieCompiler, IAutoMovieCompilerPin } from "./index";
import { box } from "./internal/test/box";
import { shot } from "./internal/test/shot";

test("film.population-model survives crowd edits and follows the model publication", async () => {
  const { AutoMovieCompiler } = await import("./index");
  let measurements = 0;
  using compiler = new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "execute" && name === "film.population-model") ++measurements;
    },
  });
  const fixed = shot("fixed");
  assert.ok(fixed.scene.type === "scene");
  const scene = fixed.scene;
  const picture = (x: number): IAutoMovieShot => ({
    ...fixed,
    scene: {
      ...scene,
      populations: [{
        design: {
          id: "row", model: "guest", count: 2, seed: 1, anchor: { x, y: 0, z: 0 }, facingDeg: 0,
          layout: { kind: "grid", rows: 1, columns: 2, spacing: { x: 1, z: 1 } },
        },
        models: [{ id: "guest", source: { type: "reference", target: "model", id: "box" } }],
      }],
    },
  });
  function read(owner: AutoMovieCompiler | IAutoMovieCompilerPin) {
    const view = owner.film.view("fixed", 0);
    assert.ok(view.success, JSON.stringify(view.success ? [] : view.errors));
    const record = view.value.populations?.[0]?.crowd.record;
    assert.ok(record);
    return record;
  }
  assert.ok(compiler.replace([box(), picture(0)]).success);
  const original = read(compiler);
  assert.equal(measurements, 1);
  const pin = compiler.pin();
  try {
    assert.ok(compiler.update(picture(2)).success);
    const moved = read(compiler);
    assert.notEqual(moved.digest, original.digest);
    assert.equal(moved.projectionRadius, original.projectionRadius);
    assert.equal(measurements, 1);
    assert.ok(compiler.update(box(6)).success);
    const larger = read(compiler);
    assert.ok(larger.projectionRadius > moved.projectionRadius);
    assert.equal(measurements, 2);
    using cold = new AutoMovieCompiler({ capacity: 0 });
    assert.ok(cold.replace([box(6), picture(2)]).success);
    assert.deepEqual(larger, read(cold));
    assert.deepEqual(read(pin), original);
    assert.ok(compiler.update(box()).success);
    assert.deepEqual(read(compiler), moved);
    assert.equal(measurements, 2);
  } finally {
    pin.release();
  }
});
