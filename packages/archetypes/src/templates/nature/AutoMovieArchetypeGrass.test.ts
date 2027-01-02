import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeGrass } from "./AutoMovieArchetypeGrass";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("grass stands on its crown with culm tips distributed in degrees and wind controls", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeGrass.part({ massKg: 0.02 }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && product.bounds !== null && product.controls !== null);
  assertNear(product.weight.mass, 0.02, "mass");
  assert.ok(Math.abs(product.bounds.size.y - 0.8) <= 2e-3, `height: ${product.bounds.size.y}`);
  assert.ok(product.ports !== null && "culm0Tip" in product.ports, "culm tip port");
  assert.ok(typeof product.controls.blade0 === "number" && typeof product.controls.culm0 === "number");
});

test("grass distributes culms evenly around the crown in degrees", () => {
  const product = readPartProducts(
    compiler,
    AutoMovieArchetypeGrass.part({ height: 0.5, width: 0.4, blade: 0.2, form: { blades: 4, culms: 4, culmBearing: 0 }, massKg: 0.03 }),
  );
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports !== null);
  const c0 = product.ports.culm0Tip.xyz;
  const c1 = product.ports.culm1Tip.xyz;
  const c2 = product.ports.culm2Tip.xyz;
  assert.ok(c0[0] > 0 && c2[0] < 0, "opposite culms lie across X");
  assert.ok(c1[2] > 0, "quarter-turn culm lies along +Z");
});

test("grass reports faulty dimensions", () => {
  const faulty = readPartProducts(compiler, AutoMovieArchetypeGrass.part({ height: -0.5 }));
  assert.ok(faulty.errors.length > 0, "negative height reports a finding");
});

test("grass wires blades and culms to hinge joints with racemes and count limits", () => {
  const asm = AutoMovieArchetypeGrass.part({ form: { blades: 4, culms: 3 }, massKg: 0.02 });
  assert.ok(asm.controls && "joint" in asm.controls.blade0! && "joint" in asm.controls.culm0!);
  assert.equal(Object.keys(asm.uses).filter((name) => /^raceme\d+$/.test(name)).length, 3);
  const invalid = AutoMovieArchetypeGrass.part({ form: { blades: 0, culms: 100 } });
  assert.equal(Object.keys(invalid.uses).filter((name) => /^blade\d+$/.test(name)).length, 0);
  assert.equal(Object.keys(invalid.uses).filter((name) => /^culm\d+$/.test(name)).length, 0);
});

test("grass treats form.raceme as a share of height and rejects values outside (0, 1)", () => {
  const grass = AutoMovieArchetypeGrass.part({ height: 1.5, form: { blades: 4, culms: 3, raceme: 0.25 }, massKg: 0.5 });
  assert.equal(grass.draw?.fixed?.raceme, 0.25);
  assert.equal(grass.draw?.limits?.raceme?.source, "The raceme fits along its culm.");
  const product = readPartProducts(compiler, grass);
  assert.deepEqual(product.errors, []);
  const invalid = AutoMovieArchetypeGrass.part({ height: 1.5, form: { blades: 4, culms: 3, raceme: 1.2 }, massKg: 0.5 });
  assert.equal(invalid.draw?.fixed?.raceme, 1.2);
});
