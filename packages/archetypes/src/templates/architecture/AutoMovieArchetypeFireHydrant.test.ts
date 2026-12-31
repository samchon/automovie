import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeFireHydrant } from "./AutoMovieArchetypeFireHydrant";

test("Fire hydrant body, bonnet nut and three outlets composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeFireHydrant.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "leftHoseMouth", "rightHoseMouth", "pumper", "nut"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["leftHoseMouth", "rightHoseMouth", "pumper", "nut"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of [] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Fire hydrant body, bonnet nut and three outlets preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeFireHydrant.part({ height: { dimension: "height" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"height"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeFireHydrant.part({ height: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeFireHydrant.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});