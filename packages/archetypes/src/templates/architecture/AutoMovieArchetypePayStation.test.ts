import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypePayStation } from "./AutoMovieArchetypePayStation";

test("Parking pay station cabinet with display and payment interfaces composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypePayStation.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "front", "side", "face", "coinSlot", "cardReader", "ticket", "keyPlusFace", "keyMinusFace", "keyCancelFace", "keyOkFace"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["front", "side", "face", "coinSlot", "cardReader", "ticket", "keyPlusFace", "keyMinusFace", "keyCancelFace", "keyOkFace"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of ["keyPlus", "keyMinus", "keyCancel", "keyOk"] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Parking pay station cabinet with display and payment interfaces preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypePayStation.part({ width: { dimension: "width" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"width"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypePayStation.part({ width: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypePayStation.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});