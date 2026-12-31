import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeCrowdBarrier } from "./AutoMovieArchetypeCrowdBarrier";

test("Modular crowd control barrier with rail, posts and feet composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeCrowdBarrier.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "rail", "top"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["rail"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of [] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Modular crowd control barrier with rail, posts and feet preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeCrowdBarrier.part({ length: { dimension: "length" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"length"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeCrowdBarrier.part({ length: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeCrowdBarrier.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});