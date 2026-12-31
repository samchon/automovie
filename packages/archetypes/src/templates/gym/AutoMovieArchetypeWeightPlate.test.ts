import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeWeightPlate } from "./AutoMovieArchetypeWeightPlate";

test("WeightPlate part returns a reusable assembly with its public base and preserves authored inputs", () => {
  const assembly = AutoMovieArchetypeWeightPlate.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base]);
  const symbolic = AutoMovieArchetypeWeightPlate.part({ diameter: { dimension: "diameter" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"diameter"'));
  const faulty = AutoMovieArchetypeWeightPlate.part({ diameter: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"));
  assert.equal(AutoMovieArchetypePart.use(assembly, { mirror: "x" }).mirror, "x");
});

test("WeightPlate with openings binds draw laws directly and forwards ports and mouth sites", () => {
  const assembly = AutoMovieArchetypeWeightPlate.part({
    diameter: 0.45,
    openings: { inner: 0.08, outer: 0.16, span: 60, rise: 15 },
  });
  assert.equal(assembly.base, "drawn");
  const drawn = assembly.uses["drawn"]!;
  assert.equal(drawn.draw?.family, "weightPlate");
  assert.equal(drawn.draw?.unseeded, "midpoint");
  assert.deepEqual(Object.keys(drawn.draw?.laws ?? {}).sort(), [
    "half",
    "halfChord",
    "mouthX",
    "mouthY",
    "rimMiddle",
  ]);
  assert.equal(drawn.bindings?.["inner"], 0.08);
  assert.equal(drawn.bindings?.["outer"], 0.16);
  assert.equal(drawn.bindings?.["span"], 60);
  assert.equal(drawn.bindings?.["rise"], 15);
  assert.ok(assembly.ports?.["bore"]);
  assert.ok(assembly.ports?.["next"]);
  assert.ok(assembly.sites?.["leftMouth"]);
  assert.ok(assembly.sites?.["rightMouth"]);
});
