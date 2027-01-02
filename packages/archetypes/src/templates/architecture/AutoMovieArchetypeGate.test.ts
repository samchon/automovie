import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeGate } from "./AutoMovieArchetypeGate";

test("Turnstile or speed gate cabinets with barrier arm and release channel composes a reusable assembly with public capabilities", () => {
  const turnstile = AutoMovieArchetypeGate.part();
  assert.equal(turnstile.type, "assembly");
  assert.ok(turnstile.uses[turnstile.base], "base use exists");
  for (const port of ["base", "passage", "top", "barrierArm", "armBar"] as const) assert.ok(turnstile.ports?.[port], "missing turnstile port " + port);
  for (const site of ["passage", "top", "armBar"] as const) assert.ok(turnstile.sites?.[site], "missing turnstile site " + site);
  for (const control of ["barrierArm", "release"] as const) assert.ok(turnstile.controls?.[control], "missing turnstile control " + control);

  const speedGate = AutoMovieArchetypeGate.part({ kind: "speedGate" });
  assert.equal(speedGate.type, "assembly");
  assert.ok(speedGate.uses[speedGate.base], "speedGate base use exists");
  for (const port of ["base", "passage", "top", "leftWing", "rightWing"] as const) assert.ok(speedGate.ports?.[port], "missing speedGate port " + port);
  for (const site of ["passage", "top"] as const) assert.ok(speedGate.sites?.[site], "missing speedGate site " + site);
  for (const control of ["leftWing", "rightWing", "release"] as const) assert.ok(speedGate.controls?.[control], "missing speedGate control " + control);
});

test("Turnstile or speed gate cabinets with barrier arm and release channel preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeGate.part({ width: { dimension: "width" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"width"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeGate.part({ width: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeGate.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});

test("Gate declares its release channel", () => {
  const assembly = AutoMovieArchetypeGate.part();
  assert.deepEqual(assembly.rig?.channels, [{ id: "release", unit: "share", range: { least: 0, most: 1 }, rest: 0 }]);
});