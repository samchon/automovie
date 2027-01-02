import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBeerTap } from "./AutoMovieArchetypeBeerTap";

test("Dual draught beer tap tower with two spouts and pulls composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeBeerTap.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "leftMouth", "rightMouth", "leftTap", "rightTap"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["leftMouth", "rightMouth", "leftTap", "rightTap"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of ["leftPull", "rightPull"] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Dual draught beer tap tower with two spouts and pulls preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeBeerTap.part({ plate: { dimension: "plate" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"plate"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeBeerTap.part({ plate: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeBeerTap.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});

test("BeerTap uses half studWidth as lever stud radius and hinges both pulls on the frame", () => {
  const assembly = AutoMovieArchetypeBeerTap.part({ studWidth: 0.04 });
  for (const side of ["left", "right"] as const) {
    const pull = assembly.uses[`${side}Pull`]?.part;
    assert.ok(pull && pull.type === "leaf");
    assert.equal(pull.element.shape.type, "tube");
    assert.deepEqual(pull.element.shape.stations[0]?.outer, { operator: "*", left: 0.5, right: 0.04 });
    assert.deepEqual(pull.element.shape.stations[1]?.outer, { operator: "*", left: 0.5, right: 0.04 });
    assert.equal(assembly.joins[`${side}Pull`]?.type, "hinge");
  }
});

test("BeerTap specimen mode switches off published bands and omits unauthored published sizes", () => {
  const specimen = AutoMovieArchetypeBeerTap.part({ source: "specimen", height: 0.4 });
  assert.equal(specimen.draw?.choices?.source.value, "specimen");
  assert.equal(specimen.draw?.bands, undefined);
  assert.equal(specimen.draw?.fixed?.height, 0.4);
  assert.equal(specimen.draw?.fixed?.columnDiameter, undefined);
});