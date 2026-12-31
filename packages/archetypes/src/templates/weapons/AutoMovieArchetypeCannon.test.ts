import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeCannon } from "./AutoMovieArchetypeCannon";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("Cannon part declares its public places, controls and mass", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeCannon.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 809.3) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["axle", "handspike", "lanyard", "leftSpin", "leftWheel", "limber", "mouth", "primer", "rightSpin", "rightWheel", "screw", "trail", "vent"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), ["elevation", "leftSpin", "recoil", "rightSpin", "screw", "screwRise"]);
});

test("Cannon mortar places mouth from authored length without duplicate frames", () => {
  const short = readPartProducts(compiler, AutoMovieArchetypeCannon.part({ kind: "mortar", length: 0.8 }));
  const long = readPartProducts(compiler, AutoMovieArchetypeCannon.part({ kind: "mortar", length: 1.8 }));
  assert.deepEqual(short.errors, []);
  assert.deepEqual(long.errors, []);
  assert.ok(short.ports?.mouth !== undefined && long.ports?.mouth !== undefined);
  assert.ok(long.ports.mouth.xyz[2] > short.ports.mouth.xyz[2]);
});

test("Cannon applies mortar model presets and attaches rolling bands and wheel sites", () => {
  const field = AutoMovieArchetypeCannon.part({ kind: "fieldGun" });
  assert.equal(field.sites?.leftSpin?.use, "leftWheel");
  assert.equal(field.sites?.rightSpin?.use, "rightWheel");
  assert.ok(field.bands?.leftRoad !== undefined && field.bands?.rightRoad !== undefined);

  const naval = AutoMovieArchetypeCannon.part({ kind: "navalGun" });
  for (const name of ["foreLeftWheel", "foreRightWheel", "hindLeftWheel", "hindRightWheel"]) {
    assert.ok(naval.uses[name] !== undefined, name);
  }
  assert.equal(naval.sites?.foreLeftSpin?.use, "foreLeftWheel");
  assert.ok(naval.bands?.foreLeftSpinRoad !== undefined && naval.bands?.hindRightSpinRoad !== undefined);

  const siege = readPartProducts(compiler, AutoMovieArchetypeCannon.part({ kind: "mortar", model: "siege10" }));
  const coehorn = readPartProducts(compiler, AutoMovieArchetypeCannon.part({ kind: "mortar", model: "coehorn24" }));
  assert.deepEqual(siege.errors, []);
  assert.deepEqual(coehorn.errors, []);
  assert.ok(siege.ports?.mouth !== undefined && coehorn.ports?.mouth !== undefined);
  assert.ok(siege.ports.mouth.xyz[2] > coehorn.ports.mouth.xyz[2]);
});
