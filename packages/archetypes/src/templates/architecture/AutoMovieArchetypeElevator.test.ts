import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeElevator } from "./AutoMovieArchetypeElevator";

test("Elevator car and landing doors with interior and call contacts composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeElevator.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "entrance", "inside", "call", "rearEntrance"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["entrance", "inside", "call", "rearEntrance"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of [] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Elevator car and landing doors with interior and call contacts preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeElevator.part({ width: { dimension: "width" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"width"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeElevator.part({ width: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeElevator.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});