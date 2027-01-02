import { readObjects } from "../../internal/test/parts/readObjects";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeHobble } from "./AutoMovieArchetypeHobble";

test("Hobble part returns a reusable assembly with its public base and preserves authored inputs", () => {
  const assembly = AutoMovieArchetypeHobble.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base]);
  const symbolic = AutoMovieArchetypeHobble.part({ strap: { dimension: "strap" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"strap"'));
  const faulty = AutoMovieArchetypeHobble.part({ strap: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"));
  assert.equal(AutoMovieArchetypePart.use(assembly, { mirror: "x" }).mirror, "x");
});

test("Hobble.attach builds a clearance-settled Part.attach mount on the wearer cannon/hoof site", () => {
  const use = AutoMovieArchetypeHobble.attach({ type: "reference", target: "part-model", id: "mare" });
  assert.ok(use.attach !== undefined);
  assert.equal(use.attach.wearer.id, "mare");
  assert.equal(use.attach.target, "site");
  assert.equal(use.attach.id, "leftForeHoof");
  assert.deepEqual(use.attach.clear, { parts: ["leftForeCannon", "rightForeCannon"], toward: [0, 0, -1], gap: 0.002 });
});

test("each cuff contact stays centered on its cannon port at both fixed strap lengths", () => {
  for (const strap of [0.4, 0.5]) {
    const hobble = AutoMovieArchetypeHobble.part({ strap, cannon: 0.03, massKg: 0.6 });
    readObjects({ hobble }, ({ port, site, weigh }) => {
      for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
        const center = port("hobble", side + "Cannon").at;
        assert.deepEqual(site("hobble", side + "Cuff").at, center);
        assert.ok(Math.abs(center[0] - sign * strap / 2) < 1e-9);
      }
      assert.ok(Math.abs(weigh("hobble").mass - 0.6) < 1e-9);
    });
  }
});
