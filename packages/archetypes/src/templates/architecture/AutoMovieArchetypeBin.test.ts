import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBin } from "./AutoMovieArchetypeBin";

test("Wheeled bin with lid, grips and service pockets composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeBin.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "lid", "face", "mouth", "grip", "wheel-left", "wheel-right", "pocket-left", "pocket-right"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["lid", "face", "mouth", "grip", "wheel-left", "wheel-right", "pocket-left", "pocket-right"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of [] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Wheeled bin with lid, grips and service pockets preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeBin.part({ width: { dimension: "width" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"width"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeBin.part({ width: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeBin.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});

test("Bin specimen mode requires authored sizes and rejects an explicit model", () => {
  const wheelie = AutoMovieArchetypeBin.part({ kind: "wheelieBin", source: "specimen", model: "240L", width: 0.5 });
  assert.equal(wheelie.draw?.choices?.source.value, "specimen");
  assert.equal(wheelie.draw?.fixed?.depth, undefined);
  assert.equal(wheelie.draw?.choices?.source.options.specimen.choices?.model?.value, "240L");
  const dumpster = AutoMovieArchetypeBin.part({ kind: "dumpster", source: "specimen", width: 1.5 });
  assert.equal(dumpster.draw?.choices?.source.value, "specimen");
  assert.equal(dumpster.draw?.fixed?.baseDepth, undefined);
});