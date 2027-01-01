import { readObjects } from "../../internal/test/parts/readObjects";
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

test("squid maintains the distal reach of every arm and both tentacles through contraction", () => {
  const short = AutoMovieArchetypeSquid.part({ arms: 8, armLength: 0.18, tentacleLength: 0.32 });
  const long = AutoMovieArchetypeSquid.part({ arms: 8, armLength: 0.21, tentacleLength: 0.39 });
  readObjects({ short, long }, ({ port, weigh }) => {
    assert.ok(Math.abs(weigh("short").mass - 0.45) < 1e-9);
    for (const contraction of [0, 1, 0]) {
      const margin = port("short", "margin", { contraction }).at;
      assert.ok(Math.abs(Math.hypot(...margin) - (contraction ? 0.04 * (1 - AutoMovieArchetypeSquid.BUILD.jet) : 0.04)) < 1e-9);
      for (const id of ["leftTentacleTip", "rightTentacleTip", ...Array.from({ length: 8 }, (_, i) => "arm" + (i + 1) + "Tip")]) {
        const a = port("short", id, { contraction }).at;
        const b = port("long", id, { contraction }).at;
        const extra = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
        assert.ok(Math.abs(extra - (id.startsWith("arm") ? 0.03 : 0.07)) < 1e-9, id);
      }
    }
  });
});
