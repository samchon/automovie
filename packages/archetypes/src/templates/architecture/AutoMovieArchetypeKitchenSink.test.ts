import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeKitchenSink } from "./AutoMovieArchetypeKitchenSink";

test("Kitchen sink cabinet, worktop, mixer and optional pouring channel composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeKitchenSink.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "edge", "bowl", "tap", "lift", "mouth"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["edge", "bowl", "tap", "lift", "mouth"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of [] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Kitchen sink cabinet, worktop, mixer and optional pouring channel preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeKitchenSink.part({ width: { dimension: "width" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"width"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeKitchenSink.part({ width: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeKitchenSink.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});