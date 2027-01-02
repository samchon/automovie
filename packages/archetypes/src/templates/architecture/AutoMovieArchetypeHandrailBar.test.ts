import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeHandrailBar } from "./AutoMovieArchetypeHandrailBar";

test("Horizontal handrail bar with a grip site and end mounts composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeHandrailBar.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  assert.ok(assembly.uses.bar && assembly.uses["support-left"] && assembly.uses["support-right"], "bar and end support uses exist");
  for (const port of ["base", "bar"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["bar"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of [] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Horizontal handrail bar with a grip site and end mounts preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeHandrailBar.part({ length: { dimension: "length" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"length"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeHandrailBar.part({ length: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeHandrailBar.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});