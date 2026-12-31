import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTightrope } from "./AutoMovieArchetypeTightrope";

test("Tightrope part returns a reusable assembly with its public base and preserves authored inputs", () => {
  const assembly = AutoMovieArchetypeTightrope.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base]);
  const symbolic = AutoMovieArchetypeTightrope.part({ height: { dimension: "height" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"height"'));
  const faulty = AutoMovieArchetypeTightrope.part({ height: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"));
  assert.equal(AutoMovieArchetypePart.use(assembly, { mirror: "x" }).mirror, "x");
});
