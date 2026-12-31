import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLadder } from "./AutoMovieArchetypeLadder";

test("Fixed or leaning ladder with side rails and numbered rung contacts composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeLadder.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "leftRail", "rightRail"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["rung1", "rung2", "rung3", "rung4", "rung5", "rung6", "rung7", "rung8"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of [] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Fixed or leaning ladder with side rails and numbered rung contacts preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeLadder.part({ width: { dimension: "width" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"width"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeLadder.part({ width: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeLadder.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});