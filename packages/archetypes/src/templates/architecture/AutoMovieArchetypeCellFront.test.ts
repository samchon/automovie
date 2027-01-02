import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeCellFront } from "./AutoMovieArchetypeCellFront";

test("Barred cell front with bars, braces and grip contacts composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeCellFront.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  assert.ok(assembly.uses.uprights && assembly.uses.braces, "uprights and braces course uses exist");
  for (const port of ["base", "bar"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["bar"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of [] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Barred cell front with bars, braces and grip contacts preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeCellFront.part({ height: { dimension: "height" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"height"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeCellFront.part({ height: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeCellFront.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});

test("CellFront uses half bar diameter as grip radius", () => {
  const assembly = AutoMovieArchetypeCellFront.part({ diameter: 0.03 });
  const uprights = assembly.uses.uprights?.part;
  assert.ok(uprights && uprights.type === "assembly");
  const barLeaf = Object.values(uprights.uses)
    .map((use) => use.part)
    .find((part) => part.type === "leaf");
  assert.ok(barLeaf && barLeaf.type === "leaf");
  const bar = barLeaf.sites?.bar?.surface;
  assert.ok(bar && bar.type === "span");
  assert.deepEqual(bar.radius, { operator: "*", left: 0.5, right: 0.03 });
});