import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypePony } from "./AutoMovieArchetypePony";

test("Pony part returns a reusable assembly with its public base and preserves authored inputs", () => {
  const assembly = AutoMovieArchetypePony.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base]);
  const symbolic = AutoMovieArchetypePony.part({ withersHeight: { dimension: "withersHeight" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"withersHeight"'));
  const faulty = AutoMovieArchetypePony.part({ withersHeight: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"));
  assert.equal(AutoMovieArchetypePart.use(assembly, { mirror: "x" }).mirror, "x");
});
