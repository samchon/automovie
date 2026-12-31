import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeCymbal } from "./AutoMovieArchetypeCymbal";

// Two feet of 9 mm radius stand 216.5 mm to the sides and one 250 mm ahead. The plate of 16 in
// ends 203.2 mm behind, and the bell 22 mm over it.
test("stands the cymbal on its feet and rocks it to both limits", () =>
  assertObjectPart(AutoMovieArchetypeCymbal.part(), {
    kg: 3,
    size: [2 * (0.25 * Math.sin(Math.PI / 3) + 0.009), 0.872, 0.259 + 0.2032],
    tolerance: 1e-3,
  }));

test("weighs a cymbal of stated sizes by its matter", () =>
  readObjects({ same: AutoMovieArchetypeCymbal.part({ height: 0.85 }), wide: AutoMovieArchetypeCymbal.part({ diameter: 0.5 }) }, ({ weigh }) => {
    // The stated height is the reference one, so the matter has to give the reference mass.
    const { mass } = weigh("same");
    assert.ok(Math.abs(mass - 3) <= 0.03, `${mass} kg`);
    assert.ok(weigh("wide").mass > mass + 0.2, "a wider plate weighs more");
  }));

test("rocks the plate of the cymbal with its bell on the felt", () =>
  readObjects({ cymbal: AutoMovieArchetypeCymbal.part() }, ({ site }) => {
    assertTriple(site("cymbal", "edge").at, [0, 0.85, -0.2032], "edge level");
    assertTriple(site("cymbal", "bell").at, [0, 0.872, 0], "bell level");
    // It turns about the felt's top at 0.848 m.
    for (const degrees of [12, -12]) {
      const angle: number = (degrees * Math.PI) / 180;
      const [sine, cosine] = [Math.sin(angle), Math.cos(angle)];
      const edge = site("cymbal", "edge", { tilt: degrees });
      assertTriple(
        edge.at,
        [0, 0.848 + 0.002 * cosine - 0.2032 * sine, -0.002 * sine - 0.2032 * cosine],
        `edge at ${degrees}`,
      );
      assertTriple(edge.out, [0, cosine, -sine], `the plate leans at ${degrees}`);
      assertTriple(
        site("cymbal", "bell", { tilt: degrees }).at,
        [0, 0.848 + 0.024 * cosine, -0.024 * sine],
        `bell at ${degrees}`,
      );
    }
  }));

test("sets the cymbal on its stated felt, mast and tripod and tips it about the felt", () => {
  const cymbal = AutoMovieArchetypeCymbal.part({
    diameter: 0.44, thickness: 0.003, height: 0.92, tilt: 10, kg: 3.6,
    bellRadius: 0.06, bellRise: 0.028, feltRadius: 0.025, felt: 0.012,
    mastRadius: 0.012, joint: 0.29, leg: 0.01, reach: 0.32,
  });
  readObjects({ cymbal }, ({ compiler, site, weigh, extent }) => {
    const model = { type: "reference", target: "part-model", id: "cymbal" } as const;
    const scene = requireArchetypeFixture(compiler.model.product(model, { type: "scene" }));
    const reader = requireArchetypeFixture(compiler.model.prepare(model, { tables: ["extent"], sites: [] }));
    for (const [name, radius, low, high] of [
      ["bell", 0.06, 0.92, 0.948],
      ["plate", 0.22, 0.917, 0.92],
      ["felt", 0.025, 0.905, 0.917],
      ["mast", 0.012, 0.29, 0.905],
    ] as const) {
      const ids = scene.parts.filter(({ id }) => id.includes(name) && !/Leg|Foot/.test(id)).map(({ id }) => id);
      assert.ok(ids.length, name);
      const x = archetypeExtent(reader, "x", ids);
      const y = archetypeExtent(reader, "y", ids);
      assertTriple([x.high, y.low, y.high], [radius, low, high], name);
    }
    for (const [index, x, z] of [
      [0, 0, 0.32], [1, 0.16 * Math.sqrt(3), -0.16], [2, -0.16 * Math.sqrt(3), -0.16],
    ] as const) {
      const ids = scene.parts.filter(({ id }) => id.includes(`mastFoot${index}`)).map(({ id }) => id);
      assert.ok(ids.length, `foot ${index}`);
      const across = archetypeExtent(reader, "x", ids);
      const along = archetypeExtent(reader, "z", ids);
      assertTriple([
        (across.low + across.high) / 2,
        archetypeExtent(reader, "y", ids).low,
        (along.low + along.high) / 2,
      ], [x, 0, z], `foot ${index} on the floor`);
    }
    assertTriple(site("cymbal", "edge").at, [0, 0.92, -0.22], "plate edge");
    assertTriple(site("cymbal", "bell").at, [0, 0.948, 0], "bell top");
    const angle = Math.PI / 18;
    assertTriple(site("cymbal", "bell", { tilt: 10 }).at, [
      0, 0.917 + 0.031 * Math.cos(angle), -0.031 * Math.sin(angle),
    ], "bell at the stop");
    assert.ok(Math.abs(extent("cymbal").max.z - 0.33) <= 1e-6);
    assert.ok(Math.abs(weigh("cymbal").mass - 3.6) <= 1e-6);
  });
});
