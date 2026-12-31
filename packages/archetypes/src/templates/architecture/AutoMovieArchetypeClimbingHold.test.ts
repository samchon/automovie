import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeClimbingHold } from "./AutoMovieArchetypeClimbingHold";

test("Sculpted climbing hold with grip and toe contacts composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeClimbingHold.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "grip", "toe"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["grip", "toe"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of [] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Sculpted climbing hold with grip and toe contacts preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeClimbingHold.part({ width: { dimension: "width" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"width"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeClimbingHold.part({ width: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeClimbingHold.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});