import assert from "node:assert/strict";
import { test } from "vitest";

import { boxPiece } from "../../internal/templates/props-equipment/legacy/object-parts/boxPiece";
import { declareObjectPart } from "../../internal/templates/props-equipment/legacy/object-parts/declareObjectPart";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertDrawnSizes } from "../../internal/test/equipment-parts/assertDrawnSizes";
import { trialBand } from "../../internal/test/equipment-parts/trialBand";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeKeyRing } from "./AutoMovieArchetypeKeyRing";

test("keeps the bare ring at zero and adds one independent swing per key", () => {
  const empty = AutoMovieArchetypeKeyRing.part({ keyCount: 0 });
  const single = AutoMovieArchetypeKeyRing.part({ keyCount: 1 });
  readObjects({ empty, single, many: AutoMovieArchetypeKeyRing.part() }, ({ compiler, sites, site, weigh }) => {
    for (const [id, controls] of [
      ["empty", []],
      ["single", ["key0"]],
      ["many", ["key0", "key1", "key2", "key3"]],
    ] as const) {
      const joints = requireArchetypeFixture(compiler.model.product(
        { type: "reference", target: "part-model", id }, { type: "joints" },
      ));
      assert.deepEqual(joints.map((joint) => joint.id).sort(), controls);
      for (const key of controls) {
        const blade = `${key}Blade`;
        assert.notDeepEqual(site(id, blade, { [key]: 45 }).at, site(id, blade).at);
      }
    }
    assert.deepEqual(sites("empty"), ["ringLoop"]);
    assertTriple(site("empty", "ringLoop").at, [0, 0, 0], "empty ring");
    assertTriple(site("empty", "ringLoop").out, [0, 0, 1], "ring axis");
    assert.ok(weigh("empty").mass > 0);
    assert.ok(weigh("empty").mass < weigh("single").mass);
    assert.deepEqual([...sites("single")].sort(), ["key0Blade", "key0Bow", "ringLoop"]);
  });
});

const radians = (degrees: number): number => (degrees * Math.PI) / 180;

/** What a circle of radius 1 encloses with the 20 flat sides that so small a round has. */
const DISC: number = 10 * Math.sin(radians(18));

/** From the ring's middle to the upper edge of a hole and to a key's tip, metres. */
const [HANGS, TIP] = [0.0139, 0.0139 + 0.055 - 0.00176];

// Four keys of 2 mm fan out at 10 and 30 degrees to either side, 22 mm wide along the ring's axis.
test("hangs four keys on the ring and swings each of them to both limits", () =>
  assertObjectPart(AutoMovieArchetypeKeyRing.part(), {
    kg: 0.04,
    size: [
      2 * (TIP * Math.sin(radians(30)) + 0.001 * Math.cos(radians(30))),
      0.016 + TIP * Math.cos(radians(10)) + 0.001 * Math.sin(radians(10)),
      0.022,
    ],
    foot: -(TIP * Math.cos(radians(10)) + 0.001 * Math.sin(radians(10))),
    tolerance: 3e-4,
  }));

test("swings one key about the wire while its neighbour hangs still", () =>
  readObjects({ ring: AutoMovieArchetypeKeyRing.part({ keyCount: 2 }) }, ({ site }) => {
    const [across, down] = [Math.sin(radians(10)), Math.cos(radians(10))];
    assertTriple(site("ring", "key0Blade").at, [-TIP * across, -TIP * down, 0], "first at rest");
    const swung = { key0: 60 };
    // The key keeps its fan and turns toward `-Z` about the edge that hangs on the wire.
    const reach = HANGS + (TIP - HANGS) * Math.cos(radians(60));
    assertTriple(
      site("ring", "key0Blade", swung).at,
      [-reach * across, -reach * down, -(TIP - HANGS) * Math.sin(radians(60))],
      "first swung",
    );
    assertTriple(site("ring", "key1Blade", swung).at, [TIP * across, -TIP * down, 0], "second");
  }));

test.each([[0.024, 0.009], [0.020, 0.009], [0.024, 0.006]] as const)(
  "keeps bows of width %s and blades of width %s apart between stops",
  (keyWidth, bladeWidth) => {
    const bunch = AutoMovieArchetypeKeyRing.part({
      keyCount: 2, keyStep: 60, swingTravel: 60, ringDiameter: 0.05,
      keyLength: 0.065, keyWidth, bowLength: 0.026, holeDiameter: 0.008,
      holeSetback: 0.002, bladeRoot: 0.001, bladeWidth, cornerRadius: 0.005,
    });
    readPartPieces(bunch, (extent) => {
      for (const key0 of [-45, -15, 15, 45])
        for (const key1 of [-45, -15, 15, 45]) {
          const state = { key0, key1 };
          const left = extent("key0", state).x;
          const right = extent("key1", state).x;
          assert.ok(left.high < right.low, `clear at ${key0} and ${key1} degrees`);
        }
    });
  },
);

test("draws the length of a key and the ring", () => {
  // The pinch stands in the middle of the solid between the hole of 7.48 mm and the shoulder.
  const pinch: number = 0.00748 + (0.022 - 0.00176 - 0.00748) / 2;
  assertDrawnSizes((drawn) => AutoMovieArchetypeKeyRing.part({ ...drawn, keyCount: 1 }), {
    keyLength: {
      band: trialBand(0.04, 0.07),
      read: ({ site }) => site("key0Bow")[1] - site("key0Blade")[1] + pinch + 0.00176,
    },
    ringDiameter: {
      band: trialBand(0.025, 0.04),
      // The wire of 1 mm radius has 0.1 mm of play in the hole.
      read: ({ site }) => 2 * (0.0011 - pinch - site("key0Bow")[1]),
    },
  });
});

test("weighs each key by its steel", () =>
  readObjects(
    Object.fromEntries(
      [1, 2].map((keyCount) => [
        `keys${keyCount}`,
        AutoMovieArchetypeKeyRing.part({
          keyCount,
          // A blank without cuts, whose area is its length times its width.
          blade: [
            { along: 0, across: -0.5 },
            { along: 1, across: -0.5 },
            { along: 1, across: 0.5 },
            { along: 0, across: 0.5 },
          ],
        }),
      ]),
    ),
    ({ weigh }) => {
      const bow: number =
        0.022 * 0.022 - (4 - DISC) * 0.0077 * 0.0077 - DISC * 0.00374 * 0.00374;
      const blade: number = (0.055 - 0.022 + 0.00088) * 0.00792;
      const more: number = weigh("keys2").mass - weigh("keys1").mass;
      assert.ok(Math.abs(more - (bow + blade) * 0.002 * 7850) <= 1e-9, `${more} kg`);
    },
  ));

test("hangs another key on every place of the ring", () => {
  const tag = declareObjectPart({
    pieces: { tag: boxPiece([0.04, 0.02, 0.003], { matter: "plastic", at: [0.02, 0, 0] }) },
    sites: {
      bow: { at: [0.005, 0, 0], surface: { type: "point" } },
      blade: { at: [0.04, 0, 0], surface: { type: "point" } },
    },
  });
  readObjects({ ring: AutoMovieArchetypeKeyRing.part({ key: tag, keyCount: 1 }) }, ({ site, weigh }) => {
    assertTriple(site("ring", "key0Bow").at, [0, -HANGS - 0.005, 0], "upper end of the tag");
    assertTriple(site("ring", "key0Blade", { key0: 60 }).at, [
      0,
      -HANGS - 0.04 * Math.cos(radians(60)),
      -0.04 * Math.sin(radians(60)),
    ], "swung tag");
    const tagMass: number = 0.04 * 0.02 * 0.003 * 925;
    // The wire has twelve sides, which enclose three times the square of its radius, revolved round 2*pi.
    const ring: number = 2 * Math.PI * 0.015 * 3 * 0.001 * 0.001 * 7850;
    assert.ok(Math.abs(weigh("ring").mass - tagMass - ring) <= 1e-9);
  });
});

test("places the bow pinch and blade tip from the stated play and hole setback", () =>
  readObjects({
    bunch: AutoMovieArchetypeKeyRing.part({
      keyCount: 1, ringDiameter: 0.04, wireDiameter: 0.002, play: 0.0005,
      keyLength: 0.065, keyWidth: 0.024, bowLength: 0.026, holeDiameter: 0.008,
      holeSetback: 0.002, bladeRoot: 0.001, bladeWidth: 0.009, cornerRadius: 0.005,
    }),
  }, ({ site }) => {
    assertTriple(site("bunch", "key0Bow").at, [0, -0.0345, 0], "bow");
    assertTriple(site("bunch", "key0Blade").at, [0, -0.0815, 0], "tip");
  }));
