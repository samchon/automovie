import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBicycle } from "./AutoMovieArchetypeBicycle";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("Bicycle declares steering, crank, counter-rotating spindles, spoked wheels and sites", () => {
  const part = AutoMovieArchetypeBicycle.part();
  const product = read(part);
  for (const id of ["seat", "leftGrip", "rightGrip", "leftPedal", "rightPedal"]) {
    assert.ok(product.sites?.some((s) => s.id === id), `site: ${id}`);
  }
  for (const c of ["steering", "crank", "leftSpindle", "rightSpindle", "frontSpin", "rearSpin"]) {
    assert.ok(product.controls !== null && c in product.controls, `control: ${c}`);
  }
  assert.ok(product.couplings?.some((c) =>
    c.type === "sum" &&
    c.terms.some(({ coordinate, factor }) => (coordinate.of === "leftSpindle" || coordinate.of === "drawn:leftSpindle") && factor === 1) &&
    c.terms.some(({ coordinate, factor }) => (coordinate.of === "crank" || coordinate.of === "drawn:crank") && factor === 1),
  ), "leftSpindle follows crank");
  assert.ok(product.couplings?.some((c) =>
    c.type === "sum" &&
    c.terms.some(({ coordinate, factor }) => (coordinate.of === "rightSpindle" || coordinate.of === "drawn:rightSpindle") && factor === 1) &&
    c.terms.some(({ coordinate, factor }) => (coordinate.of === "crank" || coordinate.of === "drawn:crank") && factor === 1),
  ), "rightSpindle follows crank");
  assert.ok((product.weight?.mass ?? 0) > 0, "positive mass");
});

test("Bicycle exposes required running-gear part names and high-detail drawings", () => {
  const part = AutoMovieArchetypeBicycle.part();
  assert.equal(part.type, "assembly");
  const inner = part.uses.drawn?.part;
  assert.ok(inner && inner.type === "assembly");
  for (const id of [
    "handlebar",
    "stem",
    "pedal-left",
    "pedal-right",
    "wheel-front",
    "wheel-rear",
    "wheel-front-rim",
    "wheel-rear-rim",
    "wheel-front-hub",
    "wheel-rear-hub",
  ]) {
    assert.ok(id in inner.uses, `use: ${id}`);
  }
});

test("Bicycle responds to wheelbase-affecting chainstay and binds symbolic wheelDiameter", () => {
  const base = read(AutoMovieArchetypeBicycle.part());
  const numeric = read(AutoMovieArchetypeBicycle.part({ chainstay: 0.48 }));
  assert.ok(Math.abs(numeric.bounds!.size.z - base.bounds!.size.z) > 1e-6, "chainstay changes length");
  const symbolic = read(
    AutoMovieArchetypePart.use(AutoMovieArchetypeBicycle.part({ wheelDiameter: { dimension: "outer" } }), {
      draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 0.72 } },
    }),
  );
  assert.ok((symbolic.weight?.mass ?? 0) > 0, "symbolic wheelDiameter compiles");
});

test("Bicycle forwards faulty wheelDiameter to the compiler", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeBicycle.part({ wheelDiameter: -1 }));
  assert.ok(product.errors.length > 0, "compiler finding");
});

test("Bicycle declares one-way freewheel drive from crank to rear wheel", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeBicycle.part({
    gears: [{ chainring: 34, sprocket: 17 }],
  }));
  const freewheel = product.couplings?.find((c) => c.type === "table" && (c.id === "freewheel0" || c.id === "drawn:freewheel0"));
  assert.ok(freewheel && freewheel.type === "table", "freewheel0 table");
  assert.ok(freewheel.leader.of === "crank" || freewheel.leader.of === "drawn:crank");
  assert.ok(freewheel.follower.of === "rearSpin" || freewheel.follower.of === "drawn:rearSpin");
  assert.equal(freewheel.rows.length, 2);
  assert.equal(freewheel.rows[1]!.leader, 360);
});

test("Bicycle offers gears as one channel and omits it without gears", () => {
  const gears = [{ chainring: 34, sprocket: 17 }, { chainring: 50, sprocket: 10 }] as const;
  const geared = readPartProducts(compiler, AutoMovieArchetypeBicycle.part({ gears }));
  assert.ok(geared.controls !== null && "gear" in geared.controls, "gear control");
  assert.ok(geared.rig?.channels?.some(({ id }) => id === "gear" || id === "drawn:gear"), "gear channel");
  assert.ok(geared.couplings?.some((c) => c.type === "table" && (c.id === "freewheel0" || c.id === "drawn:freewheel0")), "freewheel0");
  assert.ok(geared.couplings?.some((c) => c.type === "table" && (c.id === "freewheel1" || c.id === "drawn:freewheel1")), "freewheel1");
  const plain = readPartProducts(compiler, AutoMovieArchetypeBicycle.part());
  assert.ok(plain.controls !== null && !("gear" in plain.controls), "no gear control");
});
