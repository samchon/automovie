import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeHandhold } from "./AutoMovieArchetypeHandhold";

test("Pole or strap handhold with grip, rail and swing contacts composes a reusable assembly with public capabilities", () => {
  const pole = AutoMovieArchetypeHandhold.part();
  assert.equal(pole.type, "assembly");
  assert.ok(pole.uses[pole.base], "pole base use exists");
  for (const port of ["base", "pole"] as const) assert.ok(pole.ports?.[port], "missing pole port " + port);
  for (const site of ["pole"] as const) assert.ok(pole.sites?.[site], "missing pole site " + site);

  const strap = AutoMovieArchetypeHandhold.part({ kind: "strap" });
  assert.equal(strap.type, "assembly");
  assert.ok(strap.uses[strap.base], "strap base use exists");
  for (const port of ["base", "rail", "strap", "swing"] as const) assert.ok(strap.ports?.[port], "missing strap port " + port);
  for (const site of ["rail", "strap"] as const) assert.ok(strap.sites?.[site], "missing strap site " + site);
  for (const control of ["swing"] as const) assert.ok(strap.controls?.[control], "missing strap control " + control);
});

test("Pole or strap handhold with grip, rail and swing contacts preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolicPole = AutoMovieArchetypeHandhold.part({ height: { dimension: "height" } });
  assert.ok(JSON.stringify(symbolicPole).includes('"dimension":"height"'), "symbolic pole height reaches declaration");
  const faultyPole = AutoMovieArchetypeHandhold.part({ height: -1 });
  assert.ok(JSON.stringify(faultyPole).includes("-1"), "invalid pole height is not repaired");

  const symbolicStrap = AutoMovieArchetypeHandhold.part({ kind: "strap", length: { dimension: "length" } });
  assert.ok(JSON.stringify(symbolicStrap).includes('"dimension":"length"'), "symbolic strap length reaches declaration");
  const faultyStrap = AutoMovieArchetypeHandhold.part({ kind: "strap", length: -1 });
  assert.ok(JSON.stringify(faultyStrap).includes("-1"), "invalid strap length is not repaired");

  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeHandhold.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});

test("Strap handhold mounts its rail and swing pivot at overhead height with authored run", () => {
  const assembly = AutoMovieArchetypeHandhold.part({ kind: "strap", height: 1.9, run: 0.45 });
  const body = assembly.uses.body?.part;
  assert.ok(body && body.type === "frame");
  assert.deepEqual(body.ports.rail?.frame.xyz, [0, 1.9, 0]);
  assert.deepEqual(body.ports.swing?.frame.xyz, [0, 1.9, 0]);
  const rail = assembly.uses.rail?.part;
  assert.ok(rail && rail.type === "leaf" && rail.element.shape.type === "tube");
  assert.deepEqual(rail.element.shape.stations[0]?.y, { operator: "*", left: -0.5, right: 0.45 });
  assert.deepEqual(rail.element.shape.stations[1]?.y, { operator: "*", left: 0.5, right: 0.45 });
});