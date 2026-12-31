import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypeContact } from "../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeCoasterCar } from "./AutoMovieArchetypeCoasterCar";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("CoasterCar declares its default sites and mass", () => {
  const product = read(AutoMovieArchetypeCoasterCar.part());
  assert.ok(product.sites?.some(({ id }) => id === "seat"), "published site");
  assert.ok((product.weight?.mass ?? 0) > 0, "positive mass");
});

test("CoasterCar responds to length", () => {
  const base = read(AutoMovieArchetypeCoasterCar.part());
  const changed = read(AutoMovieArchetypeCoasterCar.part({ length: 1.6 }));
  const a = base.bounds!;
  const b = changed.bounds!;
  const delta = Math.abs(a.size.x - b.size.x) + Math.abs(a.size.y - b.size.y) + Math.abs(a.size.z - b.size.z);
  assert.ok(delta > 1e-6, "bounds change");
});

test("CoasterCar binds symbolic length from its enclosing draw", () => {
  const numeric = read(AutoMovieArchetypeCoasterCar.part({ length: 1.6 }));
  const symbolic = read(AutoMovieArchetypePart.use(
    AutoMovieArchetypeCoasterCar.part({ length: { dimension: "outer" } }),
    { draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 1.6 } } },
  ));
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(symbolic.bounds!.size[axis] - numeric.bounds!.size[axis]) < 1e-9, axis);
  }
});

test("CoasterCar forwards faulty length to the compiler", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeCoasterCar.part({ length: -1 }));
  assert.ok(product.errors.length > 0, "compiler finding");
});
test("CoasterCar accepts a supplied seat slot and optional restraint", () => {
  const seat = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.5, height: 0.3, depth: 0.42 },
      material: "fabric",
      weight: { type: "measured", kg: 12 },
    },
    ports: { base: { frame: { type: "turns", xyz: [0, 0, 0], turns: [] }, accepts: "both" } },
    sites: {
      seat: AutoMovieArchetypeContact.seat({
        frame: { type: "turns", xyz: [0, 0, 0], turns: [] },
        width: 0.5,
        depth: 0.42,
      }),
    },
  });
  const product = read(AutoMovieArchetypeCoasterCar.part({ seat, restraint: true }));
  assert.ok(product.sites?.some(({ id }) => id === "restraintBar"), "restraint bar site");
  assert.ok(product.controls && "restraint" in product.controls, "restraint control");
});