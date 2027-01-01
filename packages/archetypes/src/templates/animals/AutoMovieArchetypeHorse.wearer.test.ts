import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeDressing } from "../../primitives/garment/AutoMovieArchetypeDressing";
import { AutoMovieArchetypeHorse } from "./AutoMovieArchetypeHorse";

function compileHorse(params: AutoMovieArchetypeHorse.IPartParams = {}) {
  const horse = AutoMovieArchetypeHorse.part({ withersHeight: 1.72, girth: 2.04, massKg: 640, ...params });
  const model = AutoMovieArchetypePart.model("horse", AutoMovieArchetypePart.use(horse));
  const compiler = new AutoMovieCompiler();
  assert.ok(compiler.parts.replace([model]).success);
  return { compiler, horse, model };
}

test("Horse wearer rings compile into a wearer product with four trunk stations", () => {
  const { compiler, model } = compileHorse();
  try {
    const dressing = AutoMovieArchetypeDressing.draft(undefined, { id: "horseWear", wearer: model, layers: [] });
    const wearer = compiler.model.product(dressing, { type: "wearer" });
    assert.ok(wearer.success, wearer.success ? "" : JSON.stringify(wearer.errors));
    assert.ok(wearer.value.positions.length > 0);
    assert.ok(wearer.value.indices.length > 0);
    for (const name of ["croup", "barrel", "saddle", "chest"]) {
      const ring = compiler.model.product(model, { type: "section", name });
      assert.ok(ring.success, `${name}: ${ring.success ? "" : JSON.stringify(ring.errors)}`);
      const shape = ring.success ? ring.value.shape : undefined;
      assert.ok(shape !== undefined && shape.width > 0 && shape.depth > 0, `${name} shape`);
    }
    const missing = compiler.model.product(model, { type: "section", name: "missing" });
    assert.equal(missing.success, false);
    assert.deepEqual(missing.errors[0]?.segments.slice(-2), ["wearerRings", "missing"]);
  } finally {
    compiler.close();
  }
});

test("Horse wearer rings scale with the animal figure and keep symmetric stations", () => {
  const large = compileHorse();
  const small = compileHorse({ withersHeight: 1.4, girth: 1.65, massKg: 350 });
  try {
    const largeSaddle = large.compiler.model.product(large.model, { type: "section", name: "saddle" });
    const smallSaddle = small.compiler.model.product(small.model, { type: "section", name: "saddle" });
    assert.ok(largeSaddle.success && smallSaddle.success);
    const largeShape = largeSaddle.success ? largeSaddle.value.shape : undefined;
    const smallShape = smallSaddle.success ? smallSaddle.value.shape : undefined;
    if (largeShape === undefined || smallShape === undefined) assert.fail("saddle shapes");
    assert.ok(largeShape.width > smallShape.width, "width scales with figure");
    assert.ok(largeShape.depth > smallShape.depth, "depth scales with figure");
    for (const name of ["croup", "barrel", "saddle", "chest"]) {
      const ring = large.horse.wearerRings?.[name];
      if (ring === undefined) assert.fail(`missing ring ${name}`);
      assert.equal(ring.points.length, 8);
      assert.equal(ring.line.length, 2);
      assert.deepEqual(ring.front, { x: 0, y: 1, z: 0 });
    }
  } finally {
    large.compiler.close();
    small.compiler.close();
  }
});
