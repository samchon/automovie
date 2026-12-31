import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeControl } from "./AutoMovieArchetypeControl";

test("Lever or dial control with panel, shaft and knob composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeControl.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "knob", "shaft", "dial"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["knob", "shaft", "dial"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of [] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Lever or dial control with panel, shaft and knob preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeControl.part({ height: { dimension: "height" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"height"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeControl.part({ height: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeControl.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});