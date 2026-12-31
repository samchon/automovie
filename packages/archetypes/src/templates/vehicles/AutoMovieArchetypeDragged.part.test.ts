import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeDragged } from "./AutoMovieArchetypeDragged";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("Dragged supports plough, harrow, log and sledge with sites and mass", () => {
  const plough = read(AutoMovieArchetypeDragged.part({ kind: "plough" }));
  for (const id of ["coupling", "leftGrip", "rightGrip", "share"]) {
    assert.ok(plough.sites?.some((s) => s.id === id), `plough site: ${id}`);
  }
  const harrow = read(AutoMovieArchetypeDragged.part({ kind: "harrow", tines: { bars: 3, each: 2 } }));
  assert.ok(harrow.sites?.some((s) => s.id === "coupling"), "harrow coupling");
  const log = read(AutoMovieArchetypeDragged.part({ kind: "log" }));
  assert.ok(log.sites?.some((s) => s.id === "coupling"), "log coupling");
  const sledge = read(AutoMovieArchetypeDragged.part({ kind: "sledge" }));
  assert.ok(sledge.sites?.some((s) => s.id === "inside"), "sledge inside");
});

test("Dragged responds to length and binds symbolic width", () => {
  const base = read(AutoMovieArchetypeDragged.part({ kind: "sledge" }));
  const numeric = read(AutoMovieArchetypeDragged.part({ kind: "sledge", length: 2.4 }));
  assert.ok(Math.abs(numeric.bounds!.size.z - base.bounds!.size.z) > 1e-6, "length changes bounds");
  const symbolic = read(
    AutoMovieArchetypePart.use(AutoMovieArchetypeDragged.part({ kind: "sledge", width: { dimension: "outer" } }), {
      draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 1.1 } },
    }),
  );
  assert.ok((symbolic.weight?.mass ?? 0) > 0, "symbolic width compiles");
});

test("Dragged forwards faulty width to the compiler", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeDragged.part({ kind: "log", width: -1 }));
  assert.ok(product.errors.length > 0, "compiler finding");
});
