import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTrampoline } from "./AutoMovieArchetypeTrampoline";

test("Trampoline part returns a reusable assembly with its public base and preserves authored inputs", () => {
  const assembly = AutoMovieArchetypeTrampoline.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base]);
  const symbolic = AutoMovieArchetypeTrampoline.part({ width: { dimension: "width" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"width"'));
  const faulty = AutoMovieArchetypeTrampoline.part({ width: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"));
  assert.equal(AutoMovieArchetypePart.use(assembly, { mirror: "x" }).mirror, "x");
});
