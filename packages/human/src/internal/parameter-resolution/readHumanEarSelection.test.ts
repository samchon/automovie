import assert from "node:assert/strict";

import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieHumanError, IAutoMovieHumanParts } from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import { createHumanParameterExample } from "../test/people/createHumanParameterExample";
import { readHumanEarSelection } from "./readHumanEarSelection";

test("a faulty plate and a collapsed radius leave the other ear readable", (): void => {
  const errors: IAutoMovieHumanError[] = [];
  const outline = { factory: "outline", revision: "1" };
  const plate = { length: 43, rootWidth: 12, tipCurvature: 0.5, taper: 0, sweep: 90, droop: -90 };
  // The radii are positive, but the first would vanish at the scale of the widest.
  const reach = [Number.MIN_VALUE, 1, Number.MAX_VALUE];
  assert.equal(readHumanEarSelection({ ...outline, plate, reach }, "left", errors), undefined);
  assert.deepEqual(errors.map(({ path }) => path), [
    "left.plate.taper", "left.plate.sweep", "left.plate.droop", "left.reach.0",
  ]);
  const right = { ...outline, reach: [1, 2, 1] };
  const selected = readHumanEarSelection(right, "right", errors);
  assert.deepEqual(selected, right);
  assert.notEqual(selected!.reach, right.reach);
  assert.equal(errors.length, 4);
});

test("ear choices retain valid siblings through admission, correction and replay", (): void => {
  const reach: number[] = [1, 0.9, 1, 1.1];
  const right: IAutoMovieHumanParts.IEar = { factory: "outline", revision: "1", reach };
  const author = (left: IAutoMovieHumanParts.IEar) => ({
    ...createHumanParameterExample(), design: { parts: { ears: { left, right } } },
  });
  const mixed = AutoMovieHumanParameters.admit(author({ factory: "__proto__", revision: "1" }));
  assert.ok(!mixed.success && mixed.value);
  assert.deepEqual(mixed.errors.map((error) => error.path), ["$.design.parts.ears.left.factory"]);
  const ears = mixed.value.parameters.design?.parts?.ears;
  assert.deepEqual(ears, { right });
  assert.ok(Object.isFrozen(ears.right?.reach));
  const again = AutoMovieHumanParameters.restore(mixed.value.identity);
  assert.ok(again.success);
  assert.deepEqual(again.value, mixed.value);
  const invalid = AutoMovieHumanParameters.decode(JSON.stringify(
    author({ factory: "outline", revision: "0", reach: [0, -1] }),
  ));
  assert.ok(!invalid.success && invalid.value);
  assert.deepEqual(invalid.errors.map((error) => error.path),
    ["revision", "reach", "reach.0", "reach.1"].map((key) => "$.design.parts.ears.left." + key));
  assert.deepEqual(invalid.value.parameters.design?.parts?.ears, { right });
  for (const bad of [0, -1]) {
    const outside = AutoMovieHumanParameters.admit(author({ ...right, reach: [1, bad, 1] }));
    assert.ok(!outside.success && outside.value);
    assert.ok(outside.errors.some((error) => error.path === "$.design.parts.ears.left.reach.1"));
    assert.deepEqual(outside.value.parameters.design?.parts?.ears, { right });
  }
  reach[0] = 4;
  assert.equal(ears.right?.reach?.[0], 1);
});

test("registered ear choices bind the profile to the skin identity and leave stations unchanged", (): void => {
  let placements: number = 0;
  const compiler: AutoMovieCompiler = new AutoMovieCompiler({
    observe: (event): void => {
      if (event.type === "service" && event.name === "human.rigPlacement") ++placements;
    },
  });
  const read = (parts?: IAutoMovieHumanParts) => compiler.model.product({
    type: "skin", id: "skin", detail: "draw",
    human: { type: "human", id: "person", parameters: {
      body: { anatomy: { sex: "female", stature: 1690 } },
      ...(parts && { design: { parts } }),
    } },
  }, { type: "skinPreparation" });
  try {
    const right: IAutoMovieHumanParts.IEar = { factory: "outline", revision: "1", reach: [1, 0.9, 1, 1.1] };
    const plain = read();
    const selected = read({ ears: { right } });
    const other = read({ ears: { left: right } });
    const invalid = read({ ears: { left: { ...right, revision: "2" }, right } });
    assert.ok(plain.success && selected.success && other.success && invalid.success);
    assert.notEqual(selected.value.identity, plain.value.identity);
    assert.notEqual(selected.value.identity, other.value.identity);
    assert.deepEqual(selected.value.skeleton, plain.value.skeleton);
    assert.deepEqual(selected.value.bind, plain.value.bind);
    assert.deepEqual(invalid.value, selected.value);
    assert.ok(invalid.warnings?.some((w) => w.segments.join(".").endsWith("parameters.design.parts.ears.left.revision")));
    const missing = read({ ears: { left: { ...right, revision: "0" }, right: { ...right, factory: "absent" } } });
    assert.ok(missing.success);
    assert.deepEqual(missing.value, plain.value);
    assert.deepEqual(missing.warnings?.filter((w) => w.segments.includes("ears")).map((w) => w.segments.slice(-2)),
      [["left", "revision"], ["right", "factory"]]);
    assert.deepEqual(read({ ears: {} }), plain);
    assert.deepEqual(read(), plain);
    assert.equal(placements, 7);
  } finally {
    compiler.close();
  }
});
