import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLoadingTower } from "./AutoMovieArchetypeLoadingTower";

test("Wheeled loading tower with platform, boarding and gangway composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeLoadingTower.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "boarding", "platform", "gangway", "door"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["boarding", "platform", "gangway", "door"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of [] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Wheeled loading tower with platform, boarding and gangway preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeLoadingTower.part({ width: { dimension: "width" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"width"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeLoadingTower.part({ width: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeLoadingTower.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});