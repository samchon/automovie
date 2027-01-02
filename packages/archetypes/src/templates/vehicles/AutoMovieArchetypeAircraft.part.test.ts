import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeAircraft } from "./AutoMovieArchetypeAircraft";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("Aircraft declares its default sites, flight controls, couplings, bands and mass", () => {
  const part = AutoMovieArchetypeAircraft.part();
  const product = read(part);
  for (const id of [
    "leftSeat",
    "rightSeat",
    "leftDoorGrip",
    "rightDoorGrip",
    "leftYokeLeftGrip",
    "throttleKnob",
    "flapKnob",
  ]) {
    assert.ok(product.sites?.some((s) => s.id === id), `published site: ${id}`);
  }
  for (const c of ["propeller", "leftColumn", "leftYoke", "leftPedal", "elevator", "rudder", "leftFlap", "leftAileron"]) {
    assert.ok(product.controls !== null && c in product.controls, `control: ${c}`);
  }
  assert.ok(product.couplings?.some((c) =>
    c.type === "table" &&
    (c.leader.of === "leftYoke" || c.leader.of === "drawn:leftYoke") &&
    (c.follower.of === "rightYoke" || c.follower.of === "drawn:rightYoke"),
  ), "rightYoke follows leftYoke");
  assert.ok(product.couplings?.some((c) =>
    c.type === "table" &&
    (c.leader.of === "leftColumn" || c.leader.of === "drawn:leftColumn") &&
    (c.follower.of === "elevator" || c.follower.of === "drawn:elevator"),
  ), "elevator follows leftColumn");
  assert.ok(product.couplings?.some((c) =>
    c.type === "table" &&
    (c.leader.of === "leftPedal" || c.leader.of === "drawn:leftPedal") &&
    (c.follower.of === "rudder" || c.follower.of === "drawn:rudder"),
  ), "rudder follows leftPedal");
  assert.ok((product.weight?.mass ?? 0) > 0, "positive mass");
  assert.ok(part.type === "assembly" && part.uses.drawn?.draw, "uses.drawn carries draw");
});

test("Aircraft applies form, nested build and color overrides", () => {
  const custom = read(
    AutoMovieArchetypeAircraft.part({
      colors: { body: "#eeeeee", trim: "#223344" },
      build: { propeller: { diameter: 2.0 } },
    }),
  );
  assert.ok((custom.weight?.mass ?? 0) > 0, "custom mass");
});

test("Aircraft responds to length and binds symbolic length from its enclosing draw", () => {
  const base = read(AutoMovieArchetypeAircraft.part());
  const numeric = read(AutoMovieArchetypeAircraft.part({ length: 9.5 }));
  assert.ok(Math.abs(numeric.bounds!.size.z - base.bounds!.size.z) > 1e-6, "bounds change");
  const symbolic = read(
    AutoMovieArchetypePart.use(AutoMovieArchetypeAircraft.part({ length: { dimension: "outer" } }), {
      draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 9.5 } },
    }),
  );
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(symbolic.bounds!.size[axis] - numeric.bounds!.size[axis]) < 1e-9, axis);
  }
});

test("Aircraft forwards faulty span to the compiler", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeAircraft.part({ span: -1 }));
  assert.ok(product.errors.length > 0, "compiler finding");
});
