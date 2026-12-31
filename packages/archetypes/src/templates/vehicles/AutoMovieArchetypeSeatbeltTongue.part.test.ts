import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeSeatbeltTongue } from "./AutoMovieArchetypeSeatbeltTongue";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.ports?.tip, "tip port");
  assert.ok(product.ports?.mouth, "mouth port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("SeatbeltTongue declares extrusion plate with slot and catch window holes and sites", () => {
  const part = AutoMovieArchetypeSeatbeltTongue.part();
  const product = read(part);
  for (const id of ["grip", "mouth", "tip"]) {
    assert.ok(product.sites?.some((s) => s.id === id), `published site: ${id}`);
  }
  assert.ok(Math.abs((product.weight?.mass ?? 0) - AutoMovieArchetypeSeatbeltTongue.REFERENCE.mass) < 1e-6, "mass");
  assert.ok(part.type === "assembly" && part.uses.plate?.part.type === "leaf", "plate leaf");
  const plate = part.uses.plate!.part;
  assert.equal(plate.type === "leaf" && plate.element.shape.type, "extrusion", "extruded plate");
  assert.equal(
    plate.type === "leaf" && plate.element.shape.type === "extrusion" ? plate.element.shape.holes?.length : 0,
    2,
    "slot and catch window holes",
  );
});

test("SeatbeltTongue responds to width, windowWidth and binds symbolic width", () => {
  const base = read(AutoMovieArchetypeSeatbeltTongue.part());
  const numeric = read(AutoMovieArchetypeSeatbeltTongue.part({ width: 0.07, windowWidth: 0.014 }));
  assert.ok(Math.abs(numeric.bounds!.size.x - base.bounds!.size.x) > 1e-6, "width changes bounds");
  const symbolic = read(
    AutoMovieArchetypePart.use(AutoMovieArchetypeSeatbeltTongue.part({ width: { dimension: "outer" } }), {
      draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 0.07 } },
    }),
  );
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(symbolic.bounds!.size[axis] - numeric.bounds!.size[axis]) < 1e-9, axis);
  }
});

test("SeatbeltTongue forwards faulty thickness to the compiler", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeSeatbeltTongue.part({ thickness: -1 }));
  assert.ok(product.errors.length > 0, "compiler finding");
});
