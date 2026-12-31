import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertDrawnSizes } from "../../../internal/test/equipment-parts/assertDrawnSizes";
import { trialBand } from "../../../internal/test/equipment-parts/trialBand";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeTorch } from "./AutoMovieArchetypeTorch";

// The flat sectors of the head of 28.5 mm radius leave at most 0.44 mm.
test.each([
  ["twoCellD", 0.254, 0.674],
  ["threeCellD", 0.313, 0.856],
] as const)("stands the flashlight %s on its tail and presses its switch", (model, length, kg) =>
  assertObjectPart(AutoMovieArchetypeTorch.part({ model }), {
    kg,
    size: [0.057, length, 0.057],
    tolerance: 5e-4,
  }));

test("presses the switch of the flashlight flush with the barrel", () =>
  readObjects({ torch: AutoMovieArchetypeTorch.part() }, ({ site }) => {
    // It stands 20 mm below the head of 40 mm, and 2 mm out of the barrel of 39.67 mm.
    const radius: number = 0.03967 / 2;
    const rest = site("torch", "switchPush");
    assertTriple(rest.at, [0, 0.194, radius + 0.002], "switch at rest");
    assertTriple(rest.out, [0, 0, 1], "it is pressed from the front");
    const pressed = { switch: 0.002 };
    assertTriple(site("torch", "switchPush", pressed).at, [0, 0.194, radius], "switch pressed");
    const lens = site("torch", "lens", pressed);
    assertTriple(lens.at, [0, 0.254, 0], "lens");
    assertTriple(lens.out, [0, 1, 0], "the beam leaves along the barrel");
  }));

test("draws the length of the flashlight and the place of its switch", () =>
  assertDrawnSizes((drawn) => AutoMovieArchetypeTorch.part(drawn), {
    length: { band: trialBand(0.2, 0.4), read: ({ site }) => site("lens")[1] },
    headLength: {
      band: trialBand(0.03, 0.06),
      read: ({ site }) => site("lens")[1] - 2 * site("grip")[1],
    },
    switchOffset: {
      band: trialBand(0.015, 0.03),
      read: ({ site }) => 2 * site("grip")[1] - site("switchPush")[1],
    },
  }));

test("weighs the published flashlights by their matter", () =>
  readObjects(
    { two: AutoMovieArchetypeTorch.part({ length: 0.254 }), three: AutoMovieArchetypeTorch.part({ length: 0.313 }) },
    ({ weigh }) => {
      for (const [id, kg] of [["two", 0.674], ["three", 0.856]] as const) {
        const { mass } = weigh(id);
        assert.ok(Math.abs(mass - kg) <= 0.01 * kg, `${id}: ${mass} kg`);
      }
    },
  ));
