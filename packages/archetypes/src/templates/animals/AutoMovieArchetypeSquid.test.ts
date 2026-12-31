import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeSquid } from "./AutoMovieArchetypeSquid";

test("Squid part returns a reusable assembly with its public base and preserves authored inputs", () => {
  const assembly = AutoMovieArchetypeSquid.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base]);
  const symbolic = AutoMovieArchetypeSquid.part({ mantleLength: { dimension: "mantleLength" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"mantleLength"'));
  const faulty = AutoMovieArchetypeSquid.part({ mantleLength: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"));
  assert.equal(AutoMovieArchetypePart.use(assembly, { mirror: "x" }).mirror, "x");
});
