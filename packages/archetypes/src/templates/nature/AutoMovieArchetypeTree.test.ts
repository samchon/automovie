import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeTree } from "./AutoMovieArchetypeTree";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("tree declares trunk, crown, trunk site and crown top at stated size", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeTree.part({ kind: "whiteOak", height: 24, dbh: 0.6, massKg: 1800 }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && product.bounds !== null);
  assertNear(product.weight.mass, 1800, "mass");
  assertNear(product.bounds.size.y, 24, "height");
  assert.ok((product.sites ?? []).some(({ id }) => id === "trunk"));
  const crown = product.ports!.crownTop!;
  assertNear(crown.xyz[1], 24, "crown top");
});

test("tree adds requested lower branch ports, seats and bend controls and reports faults", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeTree.part({
    kind: "whiteOak", height: 24, dbh: 0.6, crownBase: 0.5, branches: 2, branchHeight: 2, branchGap: 0.75, branchLength: 2, branchDiameter: 0.14, divergence: 137.5, seatOut: 0.45,
  }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.controls !== null && typeof product.controls.branch0Bend === "number");
  assert.ok(product.ports !== null && "bole" in product.ports && "branch0Tip" in product.ports);
  assert.ok(["branch0", "branch1", "seat0", "seat1"].every((id) => (product.sites ?? []).some((site) => site.id === id)));
  const faulty = readPartProducts(compiler, AutoMovieArchetypeTree.part({ height: -24 }));
  assert.ok(faulty.errors.length > 0, "negative height reports a finding");
});

test("tree composes BranchingPlant trunk and rosette crown, wires branch hinges and forwards rupture limit", () => {
  const asm = AutoMovieArchetypeTree.part({ kind: "whiteOak", branches: 2, rupture: 1200 });
  assert.ok(asm.controls && "joint" in asm.controls.branch0Bend!);
  assert.ok(typeof asm.totalKg === "object" && asm.totalKg !== null);
  const plant = asm.uses.plant?.part;
  assert.ok(plant && typeof plant === "object" && "type" in plant && plant.type === "assembly");
  assert.ok("trunk" in plant.uses && "crown" in plant.uses);
  assert.equal(plant.joins.crown?.type, "fixed");
  assert.deepEqual(plant.ports?.base, { use: "trunk", name: "base" });
  assert.equal(asm.joins.plant?.type, "fixed");
  const root = asm.uses.root?.part;
  assert.ok(root?.type === "frame");
  const branch0 = root.sites?.branch0;
  assert.ok(
    branch0 &&
      "bears" in branch0 &&
      typeof branch0.bears === "object" &&
      branch0.bears !== null &&
      "rupture" in branch0.bears &&
      branch0.bears.rupture === 1200,
  );
  const partialForm = AutoMovieArchetypeTree.part({
    kind: "whiteOak",
    form: { wood: { width: 0.2 }, leaf: { length: 0.15, width: 0.08 } },
  });
  assert.equal(partialForm.type, "assembly");
});

test("tree enforces custom species mass, published guard, crown base and branch clearances", () => {
  const birch = readPartProducts(
    compiler,
    AutoMovieArchetypeTree.part({
      kind: "whiteOak",
      source: "specimen",
      height: 9,
      dbh: 0.12,
      crownBase: 0.2,
      moisture: 0.8,
      species: { name: "silver birch", dryMass: 40, dryStem: 30 },
    }),
  );
  assert.deepEqual(birch.errors, []);
  assert.ok(birch.weight !== null);
  assertNear(birch.weight.mass, 72, "species wet mass");
  for (const params of [
    { source: "published" as const, species: { name: "silver birch", dryMass: 40, dryStem: 30 } },
    { species: { name: "silver birch", dryMass: 40, dryStem: 41 } },
    { crownBase: 1.2 },
    { branches: 1, branchHeight: 2, branchLength: 2, branchDiameter: 0.14, seatOut: 2.1 },
    { branches: 1, branchHeight: 0.05, branchLength: 2, branchDiameter: 0.14, seatOut: 0.45 },
    { branches: 0.5, branchHeight: 2, branchLength: 2, branchDiameter: 0.14, seatOut: 0.45 },
  ]) {
    const bad = readPartProducts(compiler, AutoMovieArchetypeTree.part(params));
    assert.ok(bad.errors.length > 0, `expected fault for ${JSON.stringify(params)}`);
  }
});
