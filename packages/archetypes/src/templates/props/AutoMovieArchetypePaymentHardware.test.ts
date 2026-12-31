import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePaymentHardware } from "./AutoMovieArchetypePaymentHardware";

// ISO/IEC 7810 gives the three sizes of an ID-1 card.
test("lays a payment card at its standard size", () =>
  assertObjectPart(AutoMovieArchetypePaymentHardware.part({ kind: "paymentCard" }), {
    kg: 0.005,
    size: [0.0856, 0.00076, 0.05398],
    tolerance: 5e-5,
  }));

test("preserves reference mass when reference card dimensions are stated explicitly", () =>
  assertObjectPart(
    AutoMovieArchetypePaymentHardware.part({
      kind: "paymentCard",
      width: 0.0856,
      height: 0.05398,
      thickness: 0.00076,
    }),
    {
      kg: 0.005,
      size: [0.0856, 0.00076, 0.05398],
      tolerance: 5e-5,
    },
  ));

// The keys stand 2.5 mm over the deck.
test("lays a card terminal on its back", () =>
  assertObjectPart(AutoMovieArchetypePaymentHardware.part({ kind: "cardTerminal" }), {
    kg: 0.35,
    size: [0.08, 0.0375, 0.18],
  }));

test("presses one key of a card terminal beside its neighbours", () =>
  readObjects({ terminal: AutoMovieArchetypePaymentHardware.part({ kind: "cardTerminal" }) }, ({ site }) => {
    const pressed = { pin5: 0.001 };
    // The deck ends 8 mm before the side of the rail, and the keys stand 19 mm apart.
    for (const [name, x, y, z] of [
      ["pin1Push", -0.023, 0.0375, 0.014],
      ["pin5Push", -0.004, 0.0365, 0.033],
      ["pin6Push", 0.015, 0.0375, 0.033],
      ["pin9Push", 0.015, 0.0375, 0.052],
      ["pinCancelPush", -0.023, 0.0375, 0.071],
      ["pin0Push", -0.004, 0.0375, 0.071],
      ["pinEnterPush", 0.015, 0.0375, 0.071],
    ] as const)
      assertTriple(site("terminal", name, pressed).at, [x, y, z], name);
  }));

test("opens the three slots of a card terminal to their own sides", () =>
  readObjects({ terminal: AutoMovieArchetypePaymentHardware.part({ kind: "cardTerminal" }) }, ({ site }) => {
    for (const [name, at, out, along] of [
      ["chipMouth", [0, 0.014, 0.09], [0, 0, 1], [1, 0, 0]],
      ["swipeMouth", [0.0336, 0.0315, 0], [0, 1, 0], [0, 0, 1]],
      ["receiptMouth", [-0.004, 0.035, -0.0522], [0, 1, 0], [1, 0, 0]],
    ] as const) {
      const read = site("terminal", name);
      assertTriple(read.at, at, name);
      assertTriple(read.out, out, `${name} opens`);
      assertTriple(read.along, along, `${name} lies`);
    }
  }));
