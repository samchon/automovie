import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeJellyfish } from "./AutoMovieArchetypeJellyfish";

test("Jellyfish part returns a reusable assembly with its public base and preserves authored inputs", () => {
  const assembly = AutoMovieArchetypeJellyfish.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base]);
  const symbolic = AutoMovieArchetypeJellyfish.part({ bellDiameter: { dimension: "bellDiameter" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"bellDiameter"'));
  const faulty = AutoMovieArchetypeJellyfish.part({ bellDiameter: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"));
  assert.equal(AutoMovieArchetypePart.use(assembly, { mirror: "x" }).mirror, "x");
});
