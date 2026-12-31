import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypePackLoad } from "./AutoMovieArchetypePackLoad";

test("PackLoad part returns a reusable assembly with its public base and preserves authored inputs", () => {
  const assembly = AutoMovieArchetypePackLoad.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base]);
  const symbolic = AutoMovieArchetypePackLoad.part({ length: { dimension: "length" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"length"'));
  const faulty = AutoMovieArchetypePackLoad.part({ length: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"));
  assert.equal(AutoMovieArchetypePart.use(assembly, { mirror: "x" }).mirror, "x");
});

test("PackLoad.attach builds a clearance-settled Part.attach mount on the wearer saddle site", () => {
  const use = AutoMovieArchetypePackLoad.attach({ type: "reference", target: "part-model", id: "mare" });
  assert.ok(use.attach !== undefined);
  assert.equal(use.attach.wearer.id, "mare");
  assert.equal(use.attach.target, "site");
  assert.equal(use.attach.id, "saddle");
  assert.deepEqual(use.attach.clear, { parts: ["trunk"], toward: [0, 1, 0], gap: 0.002 });
});
