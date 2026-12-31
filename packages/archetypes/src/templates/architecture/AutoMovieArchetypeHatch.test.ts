import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeHatch } from "./AutoMovieArchetypeHatch";

test("Roof hatch curb and cover with hinge, push and mouth contacts composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeHatch.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "mouth", "push", "hinge"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["hinge", "push", "mouth"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of [] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Roof hatch curb and cover with hinge, push and mouth contacts preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeHatch.part({ width: { dimension: "width" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"width"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeHatch.part({ width: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeHatch.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});