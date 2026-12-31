import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMovingWalkway } from "./AutoMovieArchetypeMovingWalkway";

test("Horizontal moving walkway with landings, band, handrails and run channel composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeMovingWalkway.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "entryLanding", "exitLanding", "band", "leftHandrail", "rightHandrail"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["entryLanding", "exitLanding", "band", "leftHandrail", "rightHandrail"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of ["run"] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Horizontal moving walkway with landings, band, handrails and run channel preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeMovingWalkway.part({ length: { dimension: "length" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"length"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeMovingWalkway.part({ length: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeMovingWalkway.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});

test("MovingWalkway declares its run channel", () => {
  const assembly = AutoMovieArchetypeMovingWalkway.part();
  assert.deepEqual(assembly.rig?.channels, [{ id: "run", unit: "m", range: null, rest: 0 }]);
});