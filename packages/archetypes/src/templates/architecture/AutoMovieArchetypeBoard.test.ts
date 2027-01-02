import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBoard } from "./AutoMovieArchetypeBoard";

test("Mounted marker board with writing face, tray edge and top composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeBoard.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  assert.ok(assembly.uses.board && assembly.uses.tray, "board and tray uses exist");
  for (const port of ["base", "face", "top"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["face", "top"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of [] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Mounted marker board with writing face, tray edge and top preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeBoard.part({ width: { dimension: "width" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"width"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeBoard.part({ width: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeBoard.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});