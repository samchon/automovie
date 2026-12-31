import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMirror } from "./AutoMovieArchetypeMirror";

test("Wall or cheval mirror with frame, glass face and tilt site composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeMirror.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "face", "tilt"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["face", "tilt"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of [] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Wall or cheval mirror with frame, glass face and tilt site preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeMirror.part({ width: { dimension: "width" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"width"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeMirror.part({ width: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeMirror.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});