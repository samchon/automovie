import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBollard } from "./AutoMovieArchetypeBollard";

test("Ground-standing steel bollard with shaft grip and top surface composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeBollard.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "post", "top"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["post", "top"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of [] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Ground-standing steel bollard with shaft grip and top surface preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeBollard.part({ diameter: { dimension: "diameter" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"diameter"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeBollard.part({ diameter: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeBollard.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});