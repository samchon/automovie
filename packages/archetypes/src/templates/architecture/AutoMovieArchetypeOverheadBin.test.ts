import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeOverheadBin } from "./AutoMovieArchetypeOverheadBin";

test("Overhead luggage bin with shell, lifting door and latch contacts composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeOverheadBin.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "mouth", "inside", "latchFace"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["mouth", "inside", "latchFace"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of ["doorHinge", "latch"] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Overhead luggage bin with shell, lifting door and latch contacts preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeOverheadBin.part({ width: { dimension: "width" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"width"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeOverheadBin.part({ width: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeOverheadBin.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});