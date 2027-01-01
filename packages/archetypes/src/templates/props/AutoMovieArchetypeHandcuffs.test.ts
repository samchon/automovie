import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertDrawnSizes } from "../../internal/test/equipment-parts/assertDrawnSizes";
import { trialBand } from "../../internal/test/equipment-parts/trialBand";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeHandcuffs } from "./AutoMovieArchetypeHandcuffs";

/** The inside radius of a cuff closed at the middle of 150 to 211 mm, metres. */
const BORE: number = 0.1805 / (2 * Math.PI);

// Each cuff reaches two inside radii and two strands of 7 mm out of its box of 14.5 mm. Its single
// strand stands to the front and its double one, 2.2 mm thick each, to the back.
test.each([
  ["700C", 0.048, 0.283],
  ["700C-6X", 5.5 * 0.0254, 0.298],
] as const)("lays the handcuffs %s down and swings their strands", (model, chain, kg) =>
  assertObjectPart(AutoMovieArchetypeHandcuffs.part({ model }), {
    kg,
    size: [chain + 2 * (0.0145 + 2 * BORE + 0.007), 0.012, 2 * BORE + 0.0105 + 0.0011],
    tolerance: 5e-4,
    after: { swing: { wornKey: 1 }, linkedSwing: { linkedKey: 1 } },
    bare: ["swing", "linkedSwing"],
  }));

test("opens one strand of the handcuffs with its own key while the other stays", () =>
  readObjects({ pair: AutoMovieArchetypeHandcuffs.part({ perimeter: 0.18 }) }, ({ site, port }) => {
    const bore: number = 0.18 / (2 * Math.PI);
    for (const [wear, keyhole, swing, sign] of [
      ["wear", "keyhole", "swing", -1],
      ["linkedWear", "linkedKeyhole", "linkedSwing", 1],
    ] as const) {
      const socket = site("pair", wear);
      assertTriple(socket.at, [sign * (0.0385 + bore), 0.006, -bore], wear);
      assertTriple(socket.out, [0, 0, 1], `${wear} looks into the wrist`);
      assertTriple(socket.along, [-sign, 0, 0], `${wear} runs round to the chain`);
      assertTriple(site("pair", keyhole).at, [sign * 0.03125, 0.012, 0], keyhole);
      const pin = port("pair", `joint:${swing}`);
      assertTriple(pin.at, [sign * (0.0385 + 2 * bore + 0.0035), 0.006, 0], `${swing} pin`);
      assertTriple(pin.out, [0, sign, 0], `${swing} opens toward the front`);
    }
    assertTriple(site("pair", "grip", { wornKey: 1, swing: 90 }).at, [0, 0.006, 0], "chain");
    assert.throws(() => port("pair", "joint:swing", { wornKey: 1, swing: 181 }));
    assert.throws(() => port("pair", "joint:swing", { wornKey: 1, swing: -13 }));
  }));

test("keeps the mass of the handcuffs at every perimeter", () =>
  readObjects(
    {
      tight: AutoMovieArchetypeHandcuffs.part({ perimeter: 0.15 }),
      wide: AutoMovieArchetypeHandcuffs.part({ perimeter: 0.211 }),
      told: AutoMovieArchetypeHandcuffs.part({ chain: 0.1, kg: 0.35 }),
    },
    ({ weigh }) => {
      for (const [id, kg] of [["tight", 0.283], ["wide", 0.283], ["told", 0.35]] as const)
        assert.ok(Math.abs(weigh(id).mass - kg) <= 1e-6, id);
    },
  ));

test("draws the chain and the boxes of the handcuffs", () =>
  assertDrawnSizes((drawn) => AutoMovieArchetypeHandcuffs.part({ ...drawn, perimeter: 0.18 }), {
    chain: {
      band: trialBand(0.03, 0.15),
      read: ({ site }) => 2 * (site("linkedKeyhole")[0] - 0.00725),
    },
    boxHeight: { band: trialBand(0.01, 0.016), read: ({ site }) => site("keyhole")[1] },
  }));

test("centres each lock on its box and places the pivots outside both wrist openings", () =>
  readObjects({
    pair: AutoMovieArchetypeHandcuffs.part({
      perimeter: 0.06 * Math.PI, chain: 0.05, link: 0.002, boxLength: 0.016,
      boxHeight: 0.014, boxWidth: 0.025, slotDepth: 0.01, strand: 0.004,
      build: { tooth: 2 },
    }),
  }, ({ site, port }) => {
    assertTriple(site("pair", "keyhole").at, [-0.033, 0.014, 0], "first keyhole");
    assertTriple(site("pair", "linkedWear").at, [0.071, 0.007, -0.03], "wrist");
    assertTriple(port("pair", "joint:swing").at, [-0.105, 0.007, 0], "pivot");
  }));

test("direct Handcuffs reference keeps both model fittings and the short chain", () => {
  const models = AutoMovieArchetypeHandcuffs.REFERENCE;
  for (const key of ["700C", "700C-6X"] as const) {
    assert.equal(models[key].play, 0.0003);
    assert.equal(models[key].opening, 180);
    assert.equal(models[key].tightening, 12);
    assert.equal(models[key].strand, 0.0035);
    assert.equal(models[key].boxLength, 0.0145);
  }
  assert.equal(models["700C"].chain, 0.048);
  assert.equal(Object.hasOwn(models["700C-6X"], "chain"), false);
});
