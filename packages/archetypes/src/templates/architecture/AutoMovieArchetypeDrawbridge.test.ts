import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeDrawbridge } from "./AutoMovieArchetypeDrawbridge";

test("Hinged timber drawbridge deck with heel, toe and corner contacts composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeDrawbridge.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "leaf", "top", "heel", "toe", "leftCorner", "rightCorner"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["leaf", "top", "heel", "toe", "leftCorner", "rightCorner"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of ["leaf"] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Hinged timber drawbridge deck with heel, toe and corner contacts preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeDrawbridge.part({ length: { dimension: "length" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"length"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeDrawbridge.part({ length: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeDrawbridge.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});