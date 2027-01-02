import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBin } from "./AutoMovieArchetypeBin";

test("Wheeled bin with lid, grips and service pockets composes a reusable assembly with public capabilities", () => {
  const wheelie = AutoMovieArchetypeBin.part();
  assert.equal(wheelie.type, "assembly");
  assert.ok(wheelie.uses[wheelie.base], "base use exists");
  for (const port of ["base", "face", "mouth", "grip"] as const) assert.ok(wheelie.ports?.[port], "missing wheelie port " + port);
  for (const site of ["face", "mouth", "grip"] as const) assert.ok(wheelie.sites?.[site], "missing wheelie site " + site);
  for (const control of ["lid", "wheel-left", "wheel-right"] as const) assert.ok(wheelie.controls?.[control], "missing wheelie control " + control);

  const dumpster = AutoMovieArchetypeBin.part({ kind: "dumpster" });
  assert.equal(dumpster.type, "assembly");
  assert.ok(dumpster.uses[dumpster.base], "dumpster base use exists");
  for (const port of ["base", "face", "mouth", "pocket-left", "pocket-right"] as const) assert.ok(dumpster.ports?.[port], "missing dumpster port " + port);
  for (const site of ["face", "mouth", "pocket-left", "pocket-right"] as const) assert.ok(dumpster.sites?.[site], "missing dumpster site " + site);
  for (const control of ["lid"] as const) assert.ok(dumpster.controls?.[control], "missing dumpster control " + control);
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