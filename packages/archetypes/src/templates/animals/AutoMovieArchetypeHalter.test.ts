import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeHalter } from "./AutoMovieArchetypeHalter";

test("Halter part returns a reusable assembly with its public base and preserves authored inputs", () => {
  const assembly = AutoMovieArchetypeHalter.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base]);
  const symbolic = AutoMovieArchetypeHalter.part({ radius: { dimension: "radius" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"radius"'));
  const faulty = AutoMovieArchetypeHalter.part({ radius: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"));
  assert.equal(AutoMovieArchetypePart.use(assembly, { mirror: "x" }).mirror, "x");
});

test("Halter.attach builds a clearance-settled Part.attach mount on the wearer head site", () => {
  const use = AutoMovieArchetypeHalter.attach({ type: "reference", target: "part-model", id: "mare" });
  assert.ok(use.attach !== undefined);
  assert.equal(use.attach.wearer.id, "mare");
  assert.equal(use.attach.target, "site");
  assert.equal(use.attach.id, "headgear");
  assert.deepEqual(use.attach.clear, { parts: ["head"], toward: [0, 0, -1], gap: 0.002 });
});

test("Halter honors noseband share and strap sizing overrides", () => {
  const halter = AutoMovieArchetypeHalter.part({
    length: 0.45,
    radius: 0.08,
    strapWidth: 0.02,
    strapThickness: 0.004,
    noseband: 0.6,
    massKg: 0.25,
  });
  assert.equal(halter.totalKg, 0.25);
  assert.ok(JSON.stringify(halter.uses.frame).includes("0.6"));
});
