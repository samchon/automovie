import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBeerTap } from "./AutoMovieArchetypeBeerTap";

test("Dual draught beer tap tower with two spouts and pulls composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeBeerTap.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "plate", "leftTap", "rightTap"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["leftMouth", "rightMouth", "leftTap", "rightTap", "leftPull", "rightPull"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of [] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Dual draught beer tap tower with two spouts and pulls preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeBeerTap.part({ plate: { dimension: "plate" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"plate"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeBeerTap.part({ plate: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeBeerTap.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});

test("BeerTap uses half studWidth as mouth radius and matches left/right head faces", () => {
  const assembly = AutoMovieArchetypeBeerTap.part({ studWidth: 0.04 });
  const body = assembly.uses.body?.part;
  assert.ok(body && body.type === "leaf");
  const leftMouth = body.sites?.leftMouth?.surface;
  const rightMouth = body.sites?.rightMouth?.surface;
  assert.ok(leftMouth && leftMouth.type === "round");
  assert.ok(rightMouth && rightMouth.type === "round");
  assert.deepEqual(leftMouth.radius, { operator: "*", left: 0.5, right: 0.04 });
  assert.deepEqual(rightMouth.radius, { operator: "*", left: 0.5, right: 0.04 });
  assert.equal(assembly.joins.leftOnHead?.from.name, "right");
  assert.equal(assembly.joins.rightOnHead?.from.name, "left");
});

test("BeerTap specimen mode switches off published bands and omits unauthored published sizes", () => {
  const specimen = AutoMovieArchetypeBeerTap.part({ source: "specimen", height: 0.4 });
  assert.equal(specimen.draw?.choices?.source.value, "specimen");
  assert.equal(specimen.draw?.bands, undefined);
  assert.equal(specimen.draw?.fixed?.height, 0.4);
  assert.equal(specimen.draw?.fixed?.columnDiameter, undefined);
});