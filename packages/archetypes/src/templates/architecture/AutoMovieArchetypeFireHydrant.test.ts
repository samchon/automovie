import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeFireHydrant } from "./AutoMovieArchetypeFireHydrant";

test("Fire hydrant body, bonnet nut and three outlets composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeFireHydrant.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "leftHoseMouth", "rightHoseMouth", "pumper", "nut"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["leftHoseMouth", "rightHoseMouth", "pumper", "nut"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of [] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Fire hydrant body, bonnet nut and three outlets preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeFireHydrant.part({ height: { dimension: "height" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"height"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeFireHydrant.part({ height: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeFireHydrant.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});

test("FireHydrant uses half hoseBore and pumperBore as mouth radii", () => {
  const assembly = AutoMovieArchetypeFireHydrant.part({ hoseBore: 0.08, pumperBore: 0.12 });
  const frame = assembly.uses.frame?.part;
  assert.ok(frame && frame.type === "frame");
  const left = frame.sites?.leftHoseMouth?.surface;
  const right = frame.sites?.rightHoseMouth?.surface;
  const pumper = frame.sites?.pumper?.surface;
  assert.ok(left && left.type === "round");
  assert.ok(right && right.type === "round");
  assert.ok(pumper && pumper.type === "round");
  assert.deepEqual(left.radius, { operator: "*", left: 0.5, right: 0.08 });
  assert.deepEqual(right.radius, { operator: "*", left: 0.5, right: 0.08 });
  assert.deepEqual(pumper.radius, { operator: "*", left: 0.5, right: 0.12 });
});