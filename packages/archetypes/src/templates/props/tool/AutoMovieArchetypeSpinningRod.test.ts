import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeSpinningRod } from "./AutoMovieArchetypeSpinningRod";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("spinning rod stands with grip, tip, crank grip and controls", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeSpinningRod.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && product.bounds !== null && product.controls !== null);
  assertNear(product.weight.mass, 0.4, "mass");
  assertNear(product.bounds.size.y, 2.1, "length");
  assert.deepEqual([...(product.sites ?? [])].map(({ id }) => id).sort(), ["crankGrip", "grip", "tip"]);
  assert.ok(typeof product.controls.crank === "number" && typeof product.controls.rotor === "number");
});

test("spinning rod adds bend control and reports faulty spans", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeSpinningRod.part({ bow: 15, length: 2.4 }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.controls !== null && typeof product.controls.bow === "number");
  assert.ok(product.bounds !== null);
  assertNear(product.bounds.size.y, 2.4, "length");
  const faulty = readPartProducts(compiler, AutoMovieArchetypeSpinningRod.part({ gripDiameter: -0.025 }));
  assert.ok(faulty.errors.length > 0, "negative grip diameter reports a finding");
});

test("spinning rod wires crank, rotor and bow to hinges, adds guides and forwards handle grip", () => {
  const rod = AutoMovieArchetypeSpinningRod.part({ bow: 20, guides: 4 });
  assert.ok(rod.controls && "joint" in rod.controls.crank! && "joint" in rod.controls.rotor! && "joint" in rod.controls.bow!);
  assert.equal(Object.keys(rod.uses).filter((name) => /^guide\d+$/.test(name)).length, 4);
  const custom = AutoMovieArchetypeSpinningRod.part({
    handle: {
      type: "leaf",
      element: { shape: { type: "box", width: 0.03, height: 0.2, depth: 0.03 }, material: "cork", weight: { type: "measured", kg: 0.05 } },
      ports: { base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } },
      sites: { grip: { frame: { xyz: [0, 0.1, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } },
    },
  });
  assert.equal(custom.sites?.grip?.use, "grip");
});

test("reel, crank, rotor and every guide originate on support ports", () => {
  for (const guides of [0, 5, 16]) {
    const rod = AutoMovieArchetypeSpinningRod.part({ guides });
    const root = rod.uses.root!.part;
    assert.ok(root.type === "frame");
    const names = ["grip", "rod", "reel", "crank", "rotor", ...Array.from({ length: guides }, (_, i) => "guide" + i)];
    for (const name of names) assert.equal(root.ports[name + "Mount"]!.accepts, "support", name);
    const result = readPartProducts(compiler, rod);
    assert.deepEqual(result.errors, []);
    assert.equal(result.controls?.crank, 0);
    assert.equal(result.controls?.rotor, 0);
  }
  for (const guides of [-1, 0.5, 17])
    assert.ok(readPartProducts(compiler, AutoMovieArchetypeSpinningRod.part({ guides })).errors.length > 0);
});

test("rod length reaches the draw and returns after invalid spans", () => {
  for (const [params, expected] of [[{}, 2.1], [{ length: 2.4 }, 2.4]] as const) {
    const rod = AutoMovieArchetypeSpinningRod.part(params);
    assert.equal(rod.draw!.fixed!.length, expected);
    const before = readPartProducts(compiler, rod);
    assert.deepEqual(before.errors, []);
    assertNear(before.bounds!.size.y, expected, "shaft length");
    for (const length of [0, -0.1]) {
      const invalid = AutoMovieArchetypeSpinningRod.part({ length });
      const errors = readPartProducts(compiler, invalid).errors;
      assert.ok(errors.some(({ path, value }) => path.endsWith(".length") && value === length));
      assert.deepEqual(readPartProducts(compiler, invalid).errors, errors);
    }
    assert.deepEqual(readPartProducts(compiler, rod), before);
  }
});

test("the reel knob follows the crank and the tip follows the blank independently", () => {
  const rod = AutoMovieArchetypeSpinningRod.part({
    bow: 30, crank: 0.06, gripLength: 0.2, reelRise: 0.05, reelDrop: 0.07,
    handleReach: 0.065, knobLength: 0.03, length: 2.2, retrieve: 0.6, spool: 0.04,
  });
  readObjects({ rod }, ({ site }) => {
    const knob = (crank: number) => site("rod", "crankGrip", { crank }).at;
    assertTriple(knob(0), [-0.05, 0.19, -0.07], "knob below the hub", 1e-9);
    assertTriple(knob(90), [-0.05, 0.25, -0.01], "quarter turn ahead", 1e-9);
    assertTriple(knob(180), [-0.05, 0.31, -0.07], "half turn above", 1e-9);
    assertTriple(knob(360), knob(0), "closed revolution", 1e-9);
    assertTriple(site("rod", "tip", { crank: 90 }).at, [0, 2.2, 0], "stationary blank", 1e-9);
    assertTriple(site("rod", "tip", { bow: 30 }).at, [0, 0.2 + Math.sqrt(3), 1], "bent blank", 1e-9);
    assertTriple(site("rod", "crankGrip", { bow: 30 }).at, knob(0), "stationary crank", 1e-9);
  });
  const wound = readPartProducts(compiler, rod, { crank: 90 });
  assert.deepEqual(wound.errors, []);
  assertNear(wound.controls!.rotor!, 90 * 0.6 / (2 * Math.PI * 0.04), "retrieved line");
});
