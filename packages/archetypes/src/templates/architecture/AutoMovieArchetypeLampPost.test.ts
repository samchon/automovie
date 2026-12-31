import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLampPost } from "./AutoMovieArchetypeLampPost";

test("Lamp post with base, turned shaft, luminaire and light site composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeLampPost.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "post", "light"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["post", "light"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of [] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Lamp post with base, turned shaft, luminaire and light site preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeLampPost.part({ height: { dimension: "height" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"height"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeLampPost.part({ height: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeLampPost.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});