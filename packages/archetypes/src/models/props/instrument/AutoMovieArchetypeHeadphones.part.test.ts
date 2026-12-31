import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeHeadphones } from "./AutoMovieArchetypeHeadphones";

// Pads of a quarter of the cup and the cup's own depth stand on both sides of 150 mm. The
// padding of 1.5 bands lies round the top. The flat sectors of a cup leave at most 0.7 mm of it.
test.each([
  ["overEar", undefined, 0.27, [0.255, 0.2025, 0.09]],
  ["overEar", 0.02, 0.27, [0.255, 0.2025, 0.09]],
  ["onEar", undefined, 0.19, [0.231, 0.187, 0.066]],
  ["onEar", 0.02, 0.19, [0.231, 0.187, 0.066]],
] as const)("stands the headphones %s with a spread of %s on their cups", (kind, spread, kg, size) =>
  assertObjectPart(AutoMovieArchetypeHeadphones.part({ kind, spread }), { kg, size, tolerance: 1e-3 }));

test.each([["overEar", 0.27], ["onEar", 0.19]] as const)(
  "weighs the headphones %s of stated sizes by their matter",
  (kind, kg) =>
    readObjects({ pair: AutoMovieArchetypeHeadphones.part({ kind, width: 0.15 }) }, ({ weigh }) => {
      // The stated width is the reference one, so the matter has to give the reference mass.
      const { mass } = weigh("pair");
      assert.ok(Math.abs(mass - kg) <= 0.02 * kg, `${mass} kg`);
    }),
);

test("turns both cups of the headphones flat and slides the band apart from them", () =>
  readObjects({ pair: AutoMovieArchetypeHeadphones.part() }, ({ site }) => {
    const flat = { cupSwivel: 90 };
    // A cup turns about its arm 112.5 mm aside, 37.5 mm behind the face of its pad.
    for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
      const seat = site("pair", `${side}EarSeat`);
      assertTriple(seat.at, [sign * 0.075, 0.045, 0], `${side} pad`);
      assertTriple(seat.out, [-sign, 0, 0], `${side} pad looks to the head`);
      const turned = site("pair", `${side}EarSeat`, flat);
      assertTriple(turned.at, [sign * 0.1125, 0.045, -0.0375], `${side} pad flat`);
      assertTriple(turned.out, [0, 0, -1], `${side} pad looks away from the chin`);
      assertTriple(
        site("pair", `${side}EarSeat`, { headbandStretch: 0.015 }).at,
        seat.at,
        `${side} pad under the drawn band`,
      );
    }
    assertTriple(site("pair", "headWear").at, [0, 0.1875, 0], "crown");
    assertTriple(site("pair", "headWear", flat).at, [0, 0.1875, 0], "crown stays");
    const drawn = site("pair", "headWear", { headbandStretch: 0.015 });
    assertTriple(drawn.at, [0, 0.2025, 0], "crown drawn up");
    assertTriple(drawn.out, [0, -1, 0], "it bears on the head");
  }));

test("fits the pads and cup grips to the stated shell and honours a weighed pair", () => {
  const sizes = {
    width: 0.14, cupDiameter: 0.08, cupDepth: 0.032, padThickness: 0.014,
    bandHeight: 0.11, bandThickness: 0.004, crownPad: 0.007, stretch: 0.012,
    swivel: 60, pads: "flat",
  } as const;
  readObjects({
    flat: AutoMovieArchetypeHeadphones.part(sizes),
    ring: AutoMovieArchetypeHeadphones.part({ ...sizes, pads: "ring" }),
    weighed: AutoMovieArchetypeHeadphones.part({ ...sizes, kg: 0.32 }),
  }, ({ site, weigh }) => {
    for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
      assertTriple(site("flat", side + "EarSeat").at, [sign * 0.07, 0.04, 0], side);
      assertTriple(site("flat", side + "Cup").at, [sign * 0.1, 0.04, 0], side);
    }
    assertTriple(site("flat", "headWear", { headbandStretch: 0.012 }).at, [0, 0.195, 0], "drawn");
    assert.ok(weigh("flat").mass > weigh("ring").mass);
    assert.ok(Math.abs(weigh("weighed").mass - 0.32) < 1e-9);
  });
  readPart(AutoMovieArchetypeHeadphones.part(sizes), (pair) => {
    pair.refuses({ cupSwivel: 60.01 }, { headbandStretch: 0.0121 });
    pair.omits("spread");
  });
});

test("weighs changed foam even at the reference sizes", () =>
  readObjects({
    light: AutoMovieArchetypeHeadphones.part({ build: { foam: 0.1 } }),
    heavy: AutoMovieArchetypeHeadphones.part({ build: { foam: 0.4 } }),
  }, ({ weigh }) => {
    const gain = weigh("heavy").mass - weigh("light").mass;
    // Even just the two ring cushions add more than a gram of foam.
    assert.ok(gain > 0.001, `denser foam added ${gain} kg`);
  }));

for (const spread of [undefined, 0.02])
  test(`weighs the headphones crown between hinges at spread ${spread}`, () => {
    const fitted = (crown: number) => AutoMovieArchetypeHeadphones.part({ spread, width: 0.14, build: { crown } });
    const fixture = openPartFixture({
      short: fitted(58), standard: fitted(60), long: fitted(62), full: fitted(180),
    });
    try {
      const { weigh } = fixture;
      assert.ok(weigh("short").mass < weigh("standard").mass, "shorter crown");
      assert.ok(weigh("standard").mass < weigh("long").mass, "longer crown");
      assert.ok(weigh("long").mass < weigh("full").mass, "padding all the way to both sleeves");
    } finally {
      fixture.close();
    }
  });

test("opens the band of the headphones evenly to both sides", () => {
  const pair = AutoMovieArchetypeHeadphones.part({ kind: "onEar", spread: 0.02 });
  // Turning (75, 33) mm successively about the five pivots of the 103.5 by 85 mm
  // semi-ellipse at 75°, 60°, 45°, 30° and 15° gives x = 95 mm at 1.921669124°.
  const open = { spread: 1.92166912 };
  readPart(pair, (band) => band.refuses({ spread: 1.92166913 }));
  readObjects({ pair }, ({ site }) => {
    const [left, right] = ["leftEarSeat", "rightEarSeat"].map((name) =>
      site("pair", name, open),
    );
    assertTriple(right!.at, [-left!.at[0], left!.at[1], left!.at[2]], "both alike");
    const gone: number = left!.at[0] - 0.075;
    assert.ok(Math.abs(gone - 0.02) <= 1e-9, `each cup goes ${gone} m out`);
    const lean: number = (5 * open.spread * Math.PI) / 180;
    assertTriple(left!.out, [-Math.cos(lean), -Math.sin(lean), 0], "the pad leans with the arm");
    assertTriple(site("pair", "headWear", open).at, [0, 0.175, 0], "the crown stays");
    // The arms slide down out of the band, both alike.
    for (const [name, sign] of [["leftEarSeat", 1], ["rightEarSeat", -1]] as const)
      assertTriple(
        site("pair", name, { headbandStretch: 0.015 }).at,
        [sign * 0.075, 0.018, 0],
        `${name} drawn down`,
      );
  });
});
