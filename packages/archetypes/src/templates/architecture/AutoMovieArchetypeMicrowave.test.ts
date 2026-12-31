import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMicrowave } from "./AutoMovieArchetypeMicrowave";

test("Microwave cabinet with hinged-door contacts, cavity and keypad sites composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeMicrowave.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "door", "doorGrip", "inside", "top", "mouth"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["door", "doorGrip", "inside", "top", "key0", "key1", "key2", "key3", "key4", "key5", "key6", "key7", "key8", "key9"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of [] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Microwave cabinet with hinged-door contacts, cavity and keypad sites preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeMicrowave.part({ width: { dimension: "width" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"width"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeMicrowave.part({ width: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeMicrowave.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");

  const specimen = AutoMovieArchetypeMicrowave.part({
    sizes: "specimen",
    height: 0.3,
    width: 0.5,
    depth: 0.4,
    mass: 15,
  });
  assert.ok(specimen.draw && (!("bands" in specimen.draw) || specimen.draw.bands === undefined));
  assert.equal(specimen.draw?.limits?.cavityHeight?.required, true);
});