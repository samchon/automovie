import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeHandhold } from "./AutoMovieArchetypeHandhold";

test("Pole or strap handhold with grip, rail and swing contacts composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeHandhold.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "pole", "rail", "strap", "swing"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["pole", "rail", "strap", "swing"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of [] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Pole or strap handhold with grip, rail and swing contacts preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeHandhold.part({ length: { dimension: "length" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"length"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeHandhold.part({ length: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeHandhold.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});

test("Handhold places its rail port at the part origin while keeping swing at run", () => {
  const assembly = AutoMovieArchetypeHandhold.part({ run: 0.45 });
  const body = assembly.uses.body?.part;
  assert.ok(body && body.type === "leaf");
  assert.deepEqual(body.ports.rail?.frame.xyz, [0, 0, 0]);
  assert.deepEqual(body.ports.swing?.frame.xyz, [0, 0.45, 0]);
});