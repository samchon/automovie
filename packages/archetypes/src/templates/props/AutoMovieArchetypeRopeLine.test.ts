import type { IAutoMoviePartRef } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { boxPiece } from "../../internal/templates/props-equipment/legacy/object-parts/boxPiece";
import { declareObjectPart } from "../../internal/templates/props-equipment/legacy/object-parts/declareObjectPart";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertDrawnSizes } from "../../internal/test/equipment-parts/assertDrawnSizes";
import { trialBand } from "../../internal/test/equipment-parts/trialBand";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { partYields } from "../../internal/test/parts/partYields";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeRopeLine } from "./AutoMovieArchetypeRopeLine";

test.each([
  ["rope", 9, 0.02, 0.25],
  ["lace", 1.2, 0.004, 0.00175],
] as const)("lays the %s straight on the floor", (model, length, diameter, linearMass) =>
  assertObjectPart(AutoMovieArchetypeRopeLine.part({ model }), {
    kg: length * linearMass,
    size: [length, diameter, diameter],
    tolerance: 2e-4,
  }));

test("holds the cord by either end", () =>
  readObjects({ cord: AutoMovieArchetypeRopeLine.part({ length: 2 }) }, ({ site }) => {
    for (const [name, sign] of [["firstEnd", 1], ["secondEnd", -1]] as const) {
      const end = site("cord", name);
      assertTriple(end.at, [sign, 0.01, 0], name);
      assertTriple(end.along, [sign, 0, 0], `${name} points out past the end`);
      assertTriple(end.out, [0, 1, 0], `${name} is taken from above`);
    }
  }));

test("draws the length, the diameter and the mass of a metre of the cord", () => {
  assertDrawnSizes((drawn) => AutoMovieArchetypeRopeLine.part(drawn), {
    length: { band: trialBand(1, 12), read: ({ extent }) => extent.max.x - extent.min.x },
    diameter: { band: trialBand(0.01, 0.03), read: ({ site }) => 2 * site("firstEnd")[1] },
  });
  readObjects({ cord: AutoMovieArchetypeRopeLine.part({ length: 3, linearMass: 0.4 }) }, ({ weigh }) =>
    assert.ok(Math.abs(weigh("cord").mass - 1.2) <= 1e-9));
});

test("joins a device to each end of the cord", () => {
  const device = (tall: number) =>
    declareObjectPart({
      pieces: {
        box: boxPiece([0.05, tall, 0.05], { matter: "plastic", at: [0, tall / 2, 0] }),
      },
      sites: { top: { at: [0, tall, 0], surface: { type: "point" } } },
    });
  const top = (use: string): IAutoMoviePartRef => AutoMovieArchetypePart.ref(use, "top");
  const join = (length: number, matter?: AutoMovieArchetypeRopeLine.IPartParams["matter"]) => AutoMovieArchetypePart.assemble({
    base: "cord",
    uses: {
      cord: AutoMovieArchetypePart.use(AutoMovieArchetypeRopeLine.part({ length, matter })),
      lamp: AutoMovieArchetypePart.use(device(0.1)),
      plug: AutoMovieArchetypePart.use(device(0.06)),
    },
    joins: {
      lampEnd: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("cord", "firstEnd"), AutoMovieArchetypePart.ref("lamp", "base")),
      plugEnd: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("cord", "secondEnd"), AutoMovieArchetypePart.ref("plug", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("cord", "base") },
    controls: {},
    sites: { lamp: top("lamp"), plug: top("plug") },
  });
  // Each device continues the line past its end.
  const matter = { stretch: null, bend: 0.0004, twist: 0.0002, damping: 0.9, source: "line test" };
  readObjects({ joined: join(1), measured: join(1.2, matter) }, ({ site, extent }) => {
    assertTriple(site("measured", "lamp").at, [0.7, 0.01, 0], "lamp after lengthening");
    assertTriple(site("measured", "plug").at, [-0.66, 0.01, 0], "plug after lengthening");
    assertTriple(site("joined", "lamp").at, [0.6, 0.01, 0], "far side of the lamp");
    assertTriple(site("joined", "plug").at, [-0.56, 0.01, 0], "far side of the plug");
    const { min, max } = extent("joined");
    assert.ok(Math.abs(max.x - 0.6) <= 1e-9 && Math.abs(min.x + 0.56) <= 1e-9);
  });
});

test("binds measured line properties to line in Cord", () => {
  const matter = { stretch: null, bend: 0.0004, twist: 0.0002, damping: 0.9, source: "line test" };
  const part = AutoMovieArchetypeRopeLine.part({ matter });
  const measured = Object.entries(partYields(part));
  assert.equal(measured.length, 1);
  for (const [name, value] of measured) {
    assert.match(name, /line/);
    assert.equal(value.type, "cord");
    assert.deepEqual(value.matter, matter);
    assert.equal(value.held.length, 0);
  }
  assert.deepEqual(Object.keys(partYields(AutoMovieArchetypeRopeLine.part())), []);
});
