import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeCrosstie } from "./AutoMovieArchetypeCrosstie";

test("Railway crosstie beam with top and edge contacts composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeCrosstie.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "top", "edge"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["top", "edge"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of [] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Railway crosstie beam with top and edge contacts preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeCrosstie.part({ length: { dimension: "length" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"length"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeCrosstie.part({ length: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeCrosstie.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});