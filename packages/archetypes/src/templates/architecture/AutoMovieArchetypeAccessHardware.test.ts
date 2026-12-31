import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeAccessHardware } from "./AutoMovieArchetypeAccessHardware";

test("Access control reader, keypad and credential hardware composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeAccessHardware.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["mountPlane", "bowGrip", "tip", "bladeAxis", "pinch", "tapFace", "keys0", "keys1", "keys2", "keys3", "keys4", "keys5", "keys6", "keys7", "keys8", "keys9", "enterKey", "cardZone", "button"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["bowGrip", "tip", "bladeAxis", "pinch", "tapFace", "keys0", "keys1", "keys2", "keys3", "keys4", "keys5", "keys6", "keys7", "keys8", "keys9", "enterKey", "cardZone", "button", "mountPlane"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of [] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Access control reader, keypad and credential hardware preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeAccessHardware.part({ plateWidth: { dimension: "plateWidth" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"plateWidth"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeAccessHardware.part({ plateWidth: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeAccessHardware.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});