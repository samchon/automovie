import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeHeadphones as Headphones } from "./AutoMovieArchetypeHeadphones";

// Pads of a quarter of the cup and the cup's own depth stand on both sides of 150 mm. The
// padding of 1.5 bands lies round the top. The flat sectors of a cup leave at most 0.7 mm of it.
test.each([
  ["overEar", undefined, 0.27, [0.255, 0.2025, 0.09]],
  ["overEar", 0.02, 0.27, [0.255, 0.2025, 0.09]],
  ["onEar", undefined, 0.19, [0.231, 0.187, 0.066]],
  ["onEar", 0.02, 0.19, [0.231, 0.187, 0.066]],
] as const)("stands the headphones %s with a spread of %s on their cups", (kind, spread, kg, size) =>
  assertObjectPart(Headphones.part({ kind, spread }), { kg, size, tolerance: 1e-3 }));

test.each([["overEar", 0.27], ["onEar", 0.19]] as const)(
  "weighs the headphones %s of stated sizes by their matter",
  (kind, kg) =>
    readObjects({ pair: Headphones.part({ kind, width: 0.15 }) }, ({ weigh }) => {
      // The stated width is the reference one, so the matter has to give the reference mass.
      const { mass } = weigh("pair");
      assert.ok(Math.abs(mass - kg) <= 0.02 * kg, `${mass} kg`);
    }),
);

test("turns both cups of the headphones flat and slides the band apart from them", () =>
  readObjects({ pair: Headphones.part() }, ({ site }) => {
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

test("opens the band of the headphones evenly to both sides", () =>
  readObjects({ pair: Headphones.part({ kind: "onEar", spread: 0.02 }) }, ({ site }) => {
    // Five joints of each side stand at each 15 degrees of an arch of 85 mm over 96 mm.
    const depths: number[] = [15, 30, 45, 60, 75].map(
      (angle) => 0.096 + 0.085 * Math.cos((angle * Math.PI) / 180) - 0.033,
    );
    const turn: number =
      ((180 / Math.PI) * 0.02) / depths.reduce((sum, depth) => sum + depth, 0);
    const open = { spread: 0.999 * turn };
    const [left, right] = ["leftEarSeat", "rightEarSeat"].map((name) =>
      site("pair", name, open),
    );
    assertTriple(right!.at, [-left!.at[0], left!.at[1], left!.at[2]], "both alike");
    const gone: number = left!.at[0] - 0.075;
    assert.ok(Math.abs(gone - 0.02) <= 0.001, `each cup goes ${gone} m out`);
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
  }));
