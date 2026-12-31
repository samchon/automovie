import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeEscalator } from "./AutoMovieArchetypeEscalator";

test("Escalator truss, landings, rails and run channel composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeEscalator.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "lowerLanding", "upperLanding", "leftHandrail", "rightHandrail"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["lowerLanding", "upperLanding", "leftHandrail", "rightHandrail", "lowerCurve", "inclineFoot", "inclineHead", "upperCurve"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of ["run"] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Escalator truss, landings, rails and run channel preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeEscalator.part({ rise: { dimension: "rise" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"rise"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeEscalator.part({ rise: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeEscalator.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});