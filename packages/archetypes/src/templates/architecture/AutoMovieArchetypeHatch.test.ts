import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeHatch } from "./AutoMovieArchetypeHatch";

test("Hatch composes curb, hinged cover, mouth and push sites", () => {
  const assembly = AutoMovieArchetypeHatch.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base]);
  for (const site of ["mouth", "push"] as const) assert.ok(assembly.sites?.[site], `missing site ${site}`);
  assert.ok(assembly.ports?.base);
});

test("Hatch preserves symbolic mass, faulty values, custom build/color and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeHatch.part({ mass: { dimension: "mass" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"mass"'));
  const faulty = AutoMovieArchetypeHatch.part({ mass: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"));
  const custom = AutoMovieArchetypeHatch.part({ build: { width: 1.1 }, color: "#334455" });
  assert.ok(JSON.stringify(custom).includes("#334455"));
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeHatch.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});
