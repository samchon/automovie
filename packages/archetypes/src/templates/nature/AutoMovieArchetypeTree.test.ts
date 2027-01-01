import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTree } from "./AutoMovieArchetypeTree";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("terrain trees use Jenkins kilograms for both kinds and reject invalid branch counts", () => {
  for (const [kind, b0, b1] of [["whiteOak", -2.0127, 2.4342], ["douglasFir", -2.2304, 2.4435]] as const) {
    const tree = AutoMovieArchetypeTree.part({ kind, source: "specimen", dbh: 0.6, moisture: 0 });
    assert.equal(tree.draw!.fixed!.branches, 0);
    const initial = readPartProducts(compiler, tree);
    assert.deepEqual(initial.errors, []);
    assertNear(initial.weight!.mass, Math.exp(b0 + b1 * Math.log(60)), kind);
    const measured = readPartProducts(compiler, AutoMovieArchetypeTree.part({
      kind, massKg: 123, species: { name: "silver birch", dryMass: 40, dryStem: 30 }, moisture: 0.8,
    }));
    assert.deepEqual(measured.errors, []);
    assertNear(measured.weight!.mass, 123, "measured mass precedes species mass");
    for (const branches of [-1, 0.5, 33]) {
      const invalid = AutoMovieArchetypeTree.part({ kind, branches });
      assert.equal(invalid.draw!.fixed!.branches, branches);
      const errors = readPartProducts(compiler, invalid).errors;
      assert.ok(errors.some(({ value, path }) => value === branches && path.endsWith(".branches")));
      assert.deepEqual(readPartProducts(compiler, invalid).errors, errors);
    }
    assert.deepEqual(readPartProducts(compiler, tree), initial);
  }
});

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

test("published trees balance seeded and midpoint green mass across stem, arms and crown", () => {
  for (const [kind, seed, height, diameter, water, b0, b1, rupture] of [
    ["whiteOak", 0, [24, 30], [0.91, 1.22], [0.64, 0.78], -2.0127, 2.4342, 57e6],
    ["douglasFir", 1, [50.8, 61.6], [0.871, 1.535], [0.37, 1.15], -2.2304, 2.4435, 53e6],
  ] as const) {
    const seen = new Set<number>();
    for (const draw of [undefined, seed, 2]) {
      const part = AutoMovieArchetypeTree.part({
        kind, branches: draw === 2 ? 2 : 0, branchHeight: 2, branchGap: 0.75,
        branchLength: 2, branchDiameter: 0.14, divergence: 137.5, seatOut: 0.45, rupture,
      });
      const use = draw === undefined ? part : AutoMovieArchetypePart.use(part, { seed: draw });
      const result = readPartProducts(compiler, use);
      assert.deepEqual(result.errors, []);
      assert.ok(result.dimensions && result.masses && result.weight && result.bounds);
      const d = result.dimensions;
      for (const [name, [low, high]] of [["height", height], ["dbh", diameter], ["moisture", water]] as const) {
        assert.ok(d[name]! >= low && d[name]! <= high, name);
        if (draw === undefined) assertNear(d[name]!, (low + high) / 2, name);
      }
      seen.add(d.dbh!);
      assertNear(result.bounds.min.y, 0, "ground");
      assertNear(result.bounds.max.y, d.height!, "crown top");
      const kg = Math.exp(b0 + b1 * Math.log(100 * d.dbh!)) * (1 + d.moisture!);
      const relative = (actual: number, expected: number, label: string) =>
        assert.ok(Math.abs(actual - expected) <= 1e-6 * expected, `${kind} ${label}: ${actual} vs ${expected}`);
      relative(result.weight.mass, kg, "green mass");
      const mass = (key: string) => {
        const entries = Object.entries(result.masses!).filter(([id, value]) =>
          value > 0 && id.split(/[/:]/).at(-1) === key);
        assert.equal(entries.length, 1, key);
        return entries[0]![1];
      };
      const cm = 100 * d.dbh!;
      const stem = kg * (kind === "whiteOak"
        ? Math.exp(-0.3065 - 5.424 / cm) + Math.exp(-2.0129 - 1.6805 / cm)
        : Math.exp(-0.3737 - 1.8055 / cm) + Math.exp(-2.098 - 1.1432 / cm));
      relative(mass("trunk"), stem, "stem");
      const arm = stem * (0.14 / d.dbh!) ** 2 * (d.dbh! / 2 + 2) / (d.height! * d.crownBase!);
      relative(mass("crown"), kg - stem - (draw === 2 ? 2 * arm : 0), "residual crown");
      if (draw === 2) {
        for (const id of ["branch0", "branch1"]) relative(mass(id), arm, id);
        for (const [id, lever] of [["branch0", 1], ["seat0", 0.45]] as const) {
          const site = result.sites!.find((item) => item.id === id);
          assert.ok(site && site.load !== undefined, id);
          relative(site.load, rupture * Math.PI * 0.14 ** 3 / (32 * lever), id);
        }
      } else assert.ok(!result.sites!.some(({ id }) => id.startsWith("branch")));
      assert.deepEqual(readPartProducts(compiler, use).dimensions, d);
    }
    assert.equal(seen.size, 3);
  }
});

test("branch grip and seat ride the same hinge and moisture below zero is rejected", () => {
  const tree = AutoMovieArchetypeTree.part({
    source: "specimen", dbh: 0.6, branches: 2, branchHeight: 2, branchLength: 2, branchDiameter: 0.14, seatOut: 0.45,
  });
  readObjects({ tree }, ({ site }) => {
    for (const [id, height, radius] of [["branch0", 2, 1.3], ["seat0", 2.07, 0.75]] as const) {
      const rest = site("tree", id).at;
      assertNear(rest[0], 0, id);
      assertNear(rest[1], height, id);
      assertNear(rest[2], radius, id);
      const moved = site("tree", id, { branch0Bend: 90 }).at;
      assertNear(moved[0], radius, id);
      assertNear(moved[1], height, id);
      assertNear(moved[2], 0, id);
      assert.deepEqual(site("tree", id, { branch0Bend: 0 }).at, rest);
    }
  });
  const invalid = AutoMovieArchetypeTree.part({ source: "specimen", moisture: -0.1 });
  const errors = readPartProducts(compiler, invalid).errors;
  assert.ok(errors.some(({ path, value }) => path.endsWith(".moisture") && value === -0.1));
  assert.deepEqual(readPartProducts(compiler, invalid).errors, errors);
});

test("tree measured stem keeps its kilograms when branches debit the crown", () => {
  const specimen = {
    source: "specimen", height: 10, crownBase: 0.5, dbh: 0.4,
    species: { name: "birch", dryMass: 40, dryStem: 30 }, moisture: 0.8,
    branchDiameter: 0.1, branchLength: 1.8, branchHeight: 2, branchGap: 0.75,
  } as const;
  const read = (branches: number) => readPartProducts(compiler, AutoMovieArchetypeTree.part({ ...specimen, branches }));
  const bare = read(0);
  const pair = read(2);
  for (const result of [bare, pair]) {
    assert.deepEqual(result.errors, []);
    assertNear(result.weight!.mass, 72, "wet total");
    const parts = Object.entries(result.masses!).filter(([, kg]) => kg > 0);
    const at = (name: string) => {
      const values = parts.filter(([id]) => id.split(":").at(-1) === name);
      assert.equal(values.length, 1, name);
      return values[0]![1];
    };
    assertNear(at("trunk"), 54, "measured wet stem");
    if (result === pair) {
      // Diameter ratio 1/4, length ratio 2/5. Each arm uses 1/40 of the stem volume.
      assertNear(at("branch0"), 1.35, "first arm");
      assertNear(at("branch1"), 1.35, "second arm");
      assertNear(at("crown"), 15.3, "crown after two arms");
    } else assertNear(at("crown"), 18, "bare crown");
  }
  const over = AutoMovieArchetypeTree.part({ ...specimen, branches: 2, branchDiameter: 0.4 });
  const bad = readPartProducts(compiler, over);
  assert.ok(bad.errors.some(({ reason }) => /oversubscribed/.test(reason)));
  assert.deepEqual(readPartProducts(compiler, over).errors, bad.errors);
  assert.deepEqual(read(2).masses, pair.masses);
});

test("tree plant, crown and branches mount from support ports", () => {
  for (const branches of [0, 2]) {
    const tree = AutoMovieArchetypeTree.part({ kind: "whiteOak", branches, height: 24, dbh: 0.6 });
    const root = tree.uses.root!.part;
    assert.ok(root.type === "frame");
    const names = Object.keys(root.ports).filter((name) => name.endsWith("Mount"));
    assert.equal(names.length, 2 + branches);
    for (const name of names) assert.equal(root.ports[name]!.accepts, "support", name);
    assert.deepEqual(readPartProducts(compiler, tree).errors, []);
  }
});
