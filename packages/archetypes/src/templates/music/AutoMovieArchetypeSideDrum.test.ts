import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeSideDrum } from "./AutoMovieArchetypeSideDrum";

// The hoops are 1.05 of 355.6 mm wide and stand 0.02 of 304.8 mm out of both skins.
test("stands the side drum on its lower hoop", () =>
  assertObjectPart(AutoMovieArchetypeSideDrum.part(), { kg: 6, size: [0.37338, 0.316992, 0.37338], tolerance: 1e-3 }));

test("weighs a side drum of stated sizes, rods and snares by its matter", () => {
  const { rods, snares } = AutoMovieArchetypeSideDrum.BUILD;
  readObjects(
    {
      same: AutoMovieArchetypeSideDrum.part({ depth: 12 * 0.0254 }),
      tenor: AutoMovieArchetypeSideDrum.part({ build: { snares: null } }),
      roped: AutoMovieArchetypeSideDrum.part({ build: { rods: null } }),
      more: AutoMovieArchetypeSideDrum.part({ build: { rods: { ...rods!, count: 10 }, snares } }),
    },
    ({ weigh }) => {
      // The stated depth is the reference one, so the matter has to give the reference mass.
      const { mass } = weigh("same");
      assert.ok(Math.abs(mass - 6) <= 0.06, `${mass} kg`);
      // Twelve strands of 1.4224 mm across 320.04 mm, and a rod with its lug, all of steel.
      const strands: number = 12 * Math.PI * 0.0007112 ** 2 * 0.32004 * 7850;
      const rod: number =
        (Math.PI * 0.0024892 ** 2 * 0.92 * 0.3048 + 0.012446 * 0.0762 * 0.014224) * 7850;
      for (const [name, change] of [
        ["tenor", -strands],
        ["roped", -8 * rod],
        ["more", 2 * rod],
      ] as const) {
        const shift: number = weigh(name).mass - mass;
        assert.ok(Math.abs(shift - change) <= 0.03 * Math.abs(change), `${name}: ${shift} kg`);
      }
    },
  );
});

test("pairs each side drum rod with its lug and leaves a gap for the sling", () => {
  const drum = AutoMovieArchetypeSideDrum.part({ diameter: 0.4, build: { rods: { ...AutoMovieArchetypeSideDrum.BUILD.rods!, count: 6 } } });
  readObjects({ drum }, ({ compiler }) => {
    const model = { type: "reference", target: "part-model", id: "drum" } as const;
    const scene = requireArchetypeFixture(compiler.model.product(model, { type: "scene" }));
    const reader = requireArchetypeFixture(compiler.model.prepare(model, { tables: ["extent"], sites: [] }));
    for (let i = 1; i <= 6; ++i) {
      const bearing = (i - 0.5) * Math.PI / 3;
      for (const [piece, radius] of [["rod", 0.21], ["lug", 0.203]] as const) {
        const name = piece + i;
        const parts = scene.parts.filter(({ id }) => id.includes(name)).map(({ id }) => id);
        assert.ok(parts.length > 0, name);
        const middle = (axis: "x" | "z") => {
          const { low, high } = archetypeExtent(reader, axis, parts);
          return (low + high) / 2;
        };
        assertTriple([middle("x"), 0, middle("z")], [
          radius * Math.cos(bearing), 0, -radius * Math.sin(bearing),
        ], name);
      }
    }
  });
});

test("puts the head and the sling of the side drum where its size has them", () =>
  readObjects({ drum: AutoMovieArchetypeSideDrum.part(), low: AutoMovieArchetypeSideDrum.part({ depth: 0.2 }) }, ({ site }) => {
    assertTriple(site("drum", "head").at, [0, 0.310896, 0], "head");
    assertTriple(site("drum", "head").out, [0, 1, 0], "it faces up");
    assertTriple(site("drum", "sling").at, [0.1778, 0.280416, 0], "sling under the upper hoop");
    assertTriple(site("low", "head").at, [0, 0.204, 0], "head of a lower drum");
    assertTriple(site("low", "sling").at, [0.1778, 0.184, 0], "sling of a lower drum");
  }));

test("seats a rope-tensioned tenor drum on its stated hoops without rods, lugs or snares", () => {
  const drum = AutoMovieArchetypeSideDrum.part({
    diameter: 0.4, depth: 0.25, kg: 4.5,
    build: { hoop: { wide: 1.04, height: 0.11, proud: 0.03 }, rods: null, snares: null },
  });
  assert.deepEqual(Object.keys(drum.uses).filter((id) => /^(rod|lug|snare)\d+$/.test(id)), []);
  readObjects({ drum }, ({ site, extent, weigh }) => {
    assertTriple(site("drum", "head").at, [0, 0.2575, 0], "upper skin");
    assertTriple(site("drum", "sling").at, [0.2, 0.2375, 0], "sling under the upper hoop");
    const { min, max } = extent("drum");
    assertTriple([min.y, max.y, max.x - min.x], [0, 0.265, 0.416], "two hoops");
    assert.ok(Math.abs(weigh("drum").mass - 4.5) <= 1e-6);
  });
});

test("rejects a stated row with too few rods or snares or a fractional count", () => {
  for (const count of [0, 2.5])
    refusePart(AutoMovieArchetypeSideDrum.part({ build: { rods: { ...AutoMovieArchetypeSideDrum.BUILD.rods!, count } } }), /rods/);
  for (const count of [0, 1, 2.5])
    refusePart(AutoMovieArchetypeSideDrum.part({ build: { snares: { ...AutoMovieArchetypeSideDrum.BUILD.snares!, count } } }), /snares/);
});

test("weighs a changed side drum shell or skin by its matter even at the reference sizes", () =>
  readObjects({
    plain: AutoMovieArchetypeSideDrum.part({ build: {} }),
    measured: AutoMovieArchetypeSideDrum.part({ depth: 0.3048 }),
    thick: AutoMovieArchetypeSideDrum.part({ build: { shell: 0.04 } }),
    double: AutoMovieArchetypeSideDrum.part({ build: { skin: 0.008 } }),
  }, ({ weigh }) => {
    assert.ok(Math.abs(weigh("plain").mass - 6) <= 1e-6);
    assert.ok(weigh("thick").mass > weigh("measured").mass, "the thicker shell adds wood");
    assert.ok(weigh("double").mass > weigh("measured").mass, "the thicker skins add more than the displaced wood");
  }));
