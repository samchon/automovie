import { AutoMovieArchetypeCoasterCar } from "../../../../templates/vehicles/AutoMovieArchetypeCoasterCar";
import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { comparePartProducts } from "../../../../internal/test/part-changes/comparePartProducts";
import { readPartProducts } from "../../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeAshtray } from "../../../../templates/props/AutoMovieArchetypeAshtray";
import { AutoMovieArchetypeBanknote } from "../../../../templates/props/AutoMovieArchetypeBanknote";
import { AutoMovieArchetypeBall } from "../../../../templates/sport/equipment/AutoMovieArchetypeBall";
import { assertNear } from "../../../../internal/test/archetypes/assertNear";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { loadPinnedExports, ORIGINAL_REVISION } from "./historical";

interface IOriginalNamespace {
  readonly create: (params: Readonly<Record<string, unknown>>, seed?: number) => IAutoMovieModelDeclaration;
}

test("historical Ball preserves diameter and mass with omitted seed and seed 3", { timeout: 45000 }, () => {
  const loaded = loadPinnedExports(ORIGINAL_REVISION, {
    ball: "models/sport/equipment/AutoMovieArchetypeBall.ts",
  });
  const original = (loaded.ball as { readonly AutoMovieArchetypeBall: IOriginalNamespace }).AutoMovieArchetypeBall;
  const input = { id: "ball", diameter: 0.22, mass: 0.43 };
  const compiler = new AutoMovieCompiler();
  try {
    for (const seed of [undefined, 3]) {
      const declaration = seed === undefined ? original.create(input) : original.create(input, seed);
      assert.equal(declaration.id, "ball");
      const ball = AutoMovieArchetypeBall.part({ diameter: 0.22, massKg: 0.43 });
      const before = readPartProducts(compiler, declaration);
      const after = readPartProducts(compiler, seed === undefined ? ball : AutoMovieArchetypePart.use(ball, { seed }));
      for (const product of [before, after]) {
        assert.deepEqual(product.errors, []);
        assert.ok(product.bounds && product.weight);
        for (const axis of ["x", "y", "z"] as const) {
          assertNear(product.bounds.size[axis], 0.22, `diameter ${axis} seed ${seed}`);
          assertNear(product.bounds.min[axis], axis === "y" ? 0 : -0.11, `minimum ${axis} seed ${seed}`);
        }
        assertNear(product.weight.mass, 0.43, `mass seed ${seed}`);
      }
    }
  } finally {
    compiler.close();
  }
});

test("loads the pinned original Ashtray declaration and compares valid and faulty public calls", { timeout: 45000 }, () => {
  const loaded = loadPinnedExports(ORIGINAL_REVISION, {
    ashtray: "models/props/household/AutoMovieArchetypeAshtray.ts",
    banknote: "models/props/equipment/AutoMovieArchetypeBanknote.ts",
  });
  const original = (loaded.ashtray as { readonly AutoMovieArchetypeAshtray: IOriginalNamespace })
    .AutoMovieArchetypeAshtray;
  const seed = 101;
  const compiler = new AutoMovieCompiler();
  try {
    const oldProducts = readPartProducts(compiler, original.create({ model: "nachtmann" }, seed));
    const current = readPartProducts(
      compiler,
      AutoMovieArchetypePart.use(AutoMovieArchetypeAshtray.part({ model: "nachtmann" }), { seed }),
    );
    assert.deepEqual(oldProducts.errors, []);
    assert.deepEqual(current.errors, []);
    assert.deepEqual(oldProducts.bounds?.size, current.bounds?.size);
    // Mass differs only by the binary64 summation order of the old floor+wall hulls and the
    // replacement's single turned vessel leaf.
    const mass = oldProducts.weight?.mass ?? Number.NaN;
    assert.ok(Number.isFinite(mass));
    assert.ok(Math.abs(mass - (current.weight?.mass ?? Number.NaN)) <= 64 * Number.EPSILON * Math.max(1, Math.abs(mass)));
    const comparison = comparePartProducts(oldProducts, current);
    // The pinned comparison exposes the intended representation differences instead of hiding them.
    assert.ok(comparison.solids.length > 0, "solid decomposition difference is reported");
    assert.ok(comparison.sites.length > 0, "site representation difference is reported");
    assert.ok(comparison.weight.length > 0, "inertia/centre follow the solid decomposition difference");

    const faultyOld = readPartProducts(compiler, original.create({ model: "nachtmann", diameter: -0.1 }, seed));
    const faultyCurrent = readPartProducts(compiler, AutoMovieArchetypeAshtray.part({ model: "nachtmann", diameter: -0.1 }));
    assert.ok(faultyOld.errors.length > 0, "the pinned original reports the faulty diameter");
    assert.ok(faultyCurrent.errors.length > 0, "the replacement reports the faulty diameter");

    const banknote = (loaded.banknote as Record<string, IOriginalNamespace>)["AutoMovieArchetypeBanknote"]!;
    const oldBanknote = readPartProducts(compiler, banknote.create({}));
    const currentBanknote = readPartProducts(
      compiler,
      AutoMovieArchetypePart.use(AutoMovieArchetypeBanknote.part(), { seed: 113 }),
    );
    assert.deepEqual(oldBanknote.errors, []);
    assert.deepEqual(currentBanknote.errors, []);
    assert.deepEqual(oldBanknote.bounds?.size, currentBanknote.bounds?.size);
    assert.equal(oldBanknote.weight?.mass, currentBanknote.weight?.mass);
    const banknoteDiff = comparePartProducts(oldBanknote, currentBanknote);
    assert.ok(banknoteDiff.solids.length > 0, "banknote solid identity difference is reported");
    assert.ok(banknoteDiff.sites.length > 0, "banknote site representation difference is reported");
    assert.ok(banknoteDiff.masses.length > 0, "banknote per-part mass projection difference is reported");
    assert.ok(banknoteDiff.looks.length > 0, "banknote material projection difference is reported");
    const colors = { note: "#13579b" };
    const originalNote = banknote.create({ fixed: { length: 0.156 }, colors });
    const painted = AutoMovieArchetypeBanknote.part({ length: 0.156, colors });
    for (const declaration of [
      originalNote, AutoMovieArchetypePart.use(painted, { seed: 113 }),
      AutoMovieArchetypePart.use(painted, { seed: 114 }),
    ]) {
      const product = readPartProducts(compiler, declaration);
      assert.deepEqual(product.errors, []);
      assert.ok(Object.values(product.looks!).some(({ color }) => color === "#13579b"));
      const weight = product.weight!;
      assert.ok(Math.abs(weight.mass - 0.001) < 1e-12);
      assert.ok(Math.abs(weight.centerOfMass.y - 0.000055) < 1e-12);
      const { xx, yy, zz, xy, xz, yz } = weight.inertia;
      for (const [moment, a, b] of [
        [xx, 0.00011, 0.0663], [yy, 0.156, 0.0663], [zz, 0.156, 0.00011],
      ] as const) {
        const expected = 0.001 * (a * a + b * b) / 12;
        assert.ok(Math.abs(moment - expected) <= 64 * Number.EPSILON * expected);
      }
      for (const productMoment of [xy, xz, yz]) assert.ok(Math.abs(productMoment) < 1e-18);
    }
    const badOriginal = banknote.create({ fixed: { length: -0.156 }, colors });
    const badCandidate = AutoMovieArchetypePart.use(
      AutoMovieArchetypeBanknote.part({ length: -0.156, colors }), { seed: 113 },
    );
    for (const declaration of [badOriginal, badCandidate]) {
      const faults = readPartProducts(compiler, declaration).errors;
      assert.ok(faults.length > 0);
      assert.deepEqual(readPartProducts(compiler, declaration).errors, faults);
    }
  } finally {
    compiler.close();
  }
});

test("AC39 compares the original ride car default, custom fittings and wheel clearance independently", { timeout: 45000 }, () => {
  const loaded = loadPinnedExports(ORIGINAL_REVISION, { ride: "environments/AutoMovieArchetypeEnvironmentRide.ts" });
  const { coasterCar } = (loaded.ride as { AutoMovieArchetypeEnvironmentRide: {
    coasterCar(location: undefined, id: string, car?: Readonly<Record<string, unknown>>): IAutoMovieModelDeclaration;
  } }).AutoMovieArchetypeEnvironmentRide;
  const colors = { shell: "#112233", upholstery: "#445566", steel: "#778899", wheels: "#223344" };
  const stock = { mass: 320, restraint: true };
  const custom = {
    ...stock, colors,
    build: {
      back: 0.16, seatBehind: 0.25, boardingAhead: 0.18,
      wheelRoom: { beside: 0.03, above: 0.04 }, wheelbase: 0.5,
      lap: { beside: 0.05, ahead: 0.34, over: 0.07, turn: 70 },
    },
  };
  const compiler = new AutoMovieCompiler();
  try {
    const read = (params?: typeof stock | typeof custom) => {
      const original = coasterCar(undefined, "car", params);
      assert.equal(original.id, "car");
      const before = readPartProducts(compiler, original);
      const after = readPartProducts(compiler, AutoMovieArchetypeCoasterCar.part(params));
      const extents = JSON.stringify({
        input: params === undefined ? "default" : params === stock ? "stock" : "custom",
        original: before.bounds, replacement: after.bounds,
        originalGroups: Object.keys(before.solids ?? {}), replacementGroups: Object.keys(after.solids ?? {}),
      });
      for (const product of [before, after]) {
        assert.deepEqual(product.errors, []);
        assert.ok(product.bounds);
        const label = (product === before ? "original " : "replacement ") + extents;
        assert.ok(Math.abs(product.bounds.min.y) < 1e-6, label);
        assert.ok(Math.abs(product.bounds.size.x - 1.16) < 1e-6, label);
        assert.ok(Math.abs(product.bounds.size.z - 1.58) < 1e-6, label);
        const place = (name: string) => product.sites!.find(({ id }) => id === name)?.frame.translation;
        assert.ok(Math.abs(place("boarding")!.x - 0.48) < 1e-6);
        assert.ok(Math.abs(place("boarding")!.y - 0.38) < 1e-6);
        assert.ok(Math.abs(place("seat")!.y - 0.81) < 1e-6);
        assert.equal(place("restraintBar") !== undefined, params !== undefined);
        if (params !== undefined) assert.ok(Math.abs(product.weight!.mass - 320) < 1e-6);
        if (params === custom) {
          const finishes = Object.values(product.looks!).map(({ color }) => color);
          for (const color of Object.values(colors)) assert.ok(finishes.includes(color), color);
        }
      }
      return [before, after] as const;
    };
    read();
    const standard = read(stock);
    const fitted = read(custom);
    for (const index of [0, 1] as const) {
      const shift = (name: string) => fitted[index].sites!.find(({ id }) => id === name)!.frame.translation.z
        - standard[index].sites!.find(({ id }) => id === name)!.frame.translation.z;
      assert.ok(Math.abs(shift("seat") + 0.05) < 1e-6);
      assert.ok(Math.abs(shift("boarding") - 0.02) < 1e-6);
    }
    for (const bad of [{ wheelDiameter: 0.35 }, { build: { wheelRoom: { beside: 0.01, above: 0.08 } } }]) {
      for (const declaration of [coasterCar(undefined, "tight", bad), AutoMovieArchetypeCoasterCar.part(bad)]) {
        const result = readPartProducts(compiler, declaration);
        assert.ok(result.errors.some(({ reason }) => /The wheels turn under the floor/.test(reason)));
        assert.deepEqual(readPartProducts(compiler, declaration).errors, result.errors);
      }
    }
    read();
  } finally {
    compiler.close();
  }
});

test.each(["original", "replacement"] as const)("AC39 %s default geometry stands on both rail pairs", { timeout: 45000 }, (version) => {
  const compiler = new AutoMovieCompiler();
  try {
    const declaration = version === "replacement"
      ? AutoMovieArchetypeCoasterCar.part()
      : (loadPinnedExports(ORIGINAL_REVISION, {
          ride: "environments/AutoMovieArchetypeEnvironmentRide.ts",
        }).ride as { AutoMovieArchetypeEnvironmentRide: {
          coasterCar(location: undefined, id: string): IAutoMovieModelDeclaration;
        } }).AutoMovieArchetypeEnvironmentRide.coasterCar(undefined, "plain");
    const product = readPartProducts(compiler, declaration);
    assert.deepEqual(product.errors, []);
    assert.ok(product.bounds);
    const { min, max } = product.bounds;
    const expected = [-0.58, 0.58, 0, -0.79, 0.79];
    const observed = [min.x, max.x, min.y, min.z, max.z];
    assert.ok(observed.every((value, i) => Math.abs(value - expected[i]!) < 1e-6),
      JSON.stringify({ version, observed, expected, groups: Object.keys(product.solids ?? {}) }));
    assert.equal(product.sites!.some(({ id }) => id === "restraintBar"), false);
  } finally {
    compiler.close();
  }
});
