import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeSuspensionTrainer } from "./AutoMovieArchetypeSuspensionTrainer";

test("SuspensionTrainer part returns a reusable assembly with its public base and preserves authored inputs", () => {
  const assembly = AutoMovieArchetypeSuspensionTrainer.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base]);
  const symbolic = AutoMovieArchetypeSuspensionTrainer.part({ height: { dimension: "height" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"height"'));
  const faulty = AutoMovieArchetypeSuspensionTrainer.part({ height: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"));
  assert.equal(AutoMovieArchetypePart.use(assembly, { mirror: "x" }).mirror, "x");
});
