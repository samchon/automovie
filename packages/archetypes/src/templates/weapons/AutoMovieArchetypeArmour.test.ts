import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeArmour } from "./AutoMovieArchetypeArmour";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("Armour part declares its public places, controls and mass", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeArmour.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 2.2) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["wear"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), []);
});

test("Armour maps bone names and supports closedHelmet, cuirass and mirrored gauntlets", () => {
  assert.equal(AutoMovieArchetypeArmour.bone("openHelmet"), "head");
  assert.equal(AutoMovieArchetypeArmour.bone("mail"), "chest");
  assert.equal(AutoMovieArchetypeArmour.bone("gauntlet", "right"), "rightHand");

  const helmet = readPartProducts(compiler, AutoMovieArchetypeArmour.part({ kind: "closedHelmet" }));
  assert.deepEqual(helmet.errors, []);
  assert.deepEqual(Object.keys(helmet.controls ?? {}).sort(), ["visor"]);

  const cuirass = readPartProducts(compiler, AutoMovieArchetypeArmour.part({ kind: "cuirass", thickness: 0.002 }));
  assert.deepEqual(cuirass.errors, []);
  assert.ok((cuirass.sites ?? []).some(({ id }) => id === "open"));

  const rightGauntlet = readPartProducts(compiler, AutoMovieArchetypeArmour.part({ kind: "gauntlet", side: "right" }));
  assert.deepEqual(rightGauntlet.errors, []);
  assert.deepEqual(Object.keys(rightGauntlet.controls ?? {}).sort(), ["fingers", "thumb"]);
});

test("Armour resolves MODELS presets and binds colors.leather to lining and strap leaves", () => {
  const helmet = AutoMovieArchetypeArmour.part({
    kind: "openHelmet",
    model: "met26453",
    colors: { leather: "#5c3b22" },
  });
  assert.equal(helmet.totalKg, 2.984);
  const lining = helmet.uses.lining?.part;
  assert.ok(lining !== undefined && lining.type === "leaf" && lining.element.color === "#5c3b22");

  const greave = AutoMovieArchetypeArmour.part({
    kind: "greave",
    model: "met22970",
    colors: { leather: "#332211" },
  });
  assert.equal(greave.totalKg, 0.669);
  const strap = greave.uses.strap?.part;
  assert.ok(strap !== undefined && strap.type === "leaf" && strap.element.color === "#332211");
});

test("Armour accepts form, kg, build overrides and sourced cuirass thickness band", () => {
  assert.equal(AutoMovieArchetypeArmour.BANDS.cuirass.thickness?.minimum, 0.0015);
  assert.equal(AutoMovieArchetypeArmour.BANDS.cuirass.thickness?.maximum, 0.003);
  assert.equal(AutoMovieArchetypeArmour.BANDS.cuirass.thickness?.unit, "m");

  const cuisse = AutoMovieArchetypeArmour.part({
    form: { shell: "limb", segment: "upperLeg" },
    side: "right",
    height: 0.3,
    width: 0.19,
    depth: 0.2,
    thickness: 0.0015,
    kg: 1.2,
  });
  assert.equal(cuisse.totalKg, 1.2);
  assert.ok(cuisse.controls?.open !== undefined);
  assert.ok(cuisse.uses.strap !== undefined);

  const cuirass = AutoMovieArchetypeArmour.part({
    kind: "cuirass",
    model: "met23084",
    build: {
      torso: { neck: 0.4, shoulder: 0.2, arm: 0.4, spread: 1 / 3 },
      opening: { cuirass: 90, limb: 120 },
    },
  });
  assert.ok(cuirass.controls?.open !== undefined);
});
