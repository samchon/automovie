import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeGate } from "./AutoMovieArchetypeGate";

test("Turnstile or speed gate cabinets with barrier arm and release channel composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeGate.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "passage", "top", "barrierArm", "armBar", "leftWing", "rightWing"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["passage", "top", "barrierArm", "armBar", "leftWing", "rightWing"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of ["release"] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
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