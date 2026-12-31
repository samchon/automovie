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

test("Squid honors custom finRoot placement ratio", () => {
  const custom = AutoMovieArchetypeSquid.part({ finRoot: 0.3 });
  assert.ok(JSON.stringify(custom.uses.mantle).includes("0.3"));
});

test("Squid build path preserves funnel, bowed loft fins, multi-link arms/tentacles and zero mass", () => {
  const built = AutoMovieArchetypeSquid.part({
    mantleLength: 0.3,
    mantleDiameter: 0.08,
    finSpan: 0.14,
    armLength: 0.18,
    tentacleLength: 0.32,
    massKg: 0,
    build: AutoMovieArchetypeSquid.BUILD,
  });
  assert.equal(built.totalKg, 0);
  assert.ok(built.uses.funnel !== undefined);
  assert.ok(built.uses.limb1Link4 !== undefined);
  assert.ok(built.uses.leftLimbLink6 !== undefined);
  assert.deepEqual(built.bends?.map((b) => b.part).sort(), ["leftFin", "rightFin"]);
});
