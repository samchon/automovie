import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeFloorHazardPatch } from "./AutoMovieArchetypeFloorHazardPatch";

test("Floor hazard patch or wet floor marker with edge and center contacts composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeFloorHazardPatch.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "center", "perimeter", "signGrip"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["perimeter", "center", "signGrip", "frontFold", "backFold"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of [] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Floor hazard patch or wet floor marker with edge and center contacts preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeFloorHazardPatch.part({ width: { dimension: "width" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"width"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeFloorHazardPatch.part({ width: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeFloorHazardPatch.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});