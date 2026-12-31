import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertDrawnSizes } from "../../../internal/test/equipment-parts/assertDrawnSizes";
import { trialBand } from "../../../internal/test/equipment-parts/trialBand";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { assertPartColorChange } from "../../../internal/test/parts/assertPartColorChange";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeWallet } from "./AutoMovieArchetypeWallet";

test("applies the selected finish to the drawn parts at both detail levels", () =>
  assertPartColorChange((color) => AutoMovieArchetypeWallet.part({ colors: { pocket: color } })));

test("lays the reference wallet shut at its size and mass", () =>
  assertObjectPart(AutoMovieArchetypeWallet.part(), { kg: 0.08, size: [0.11, 0.018, 0.09] }));

// The leather of 1.44 mm and the card's room of 0.9 mm leave an edge of 6.66 mm to each leaf.
test("opens the wallet until both leaves lie on one plane", () =>
  readObjects({ wallet: AutoMovieArchetypeWallet.part({ foldTravel: 180 }) }, ({ site }) => {
    const [half, edge] = [0.00666 / 2, 0.018 - 0.00666 / 2];
    assertTriple(site("wallet", "leftFlap").at, [0.055, half, 0], "lower flap");
    assertTriple(site("wallet", "rightFlap").at, [0.055, edge, 0], "upper flap shut");
    assertTriple(site("wallet", "spine").at, [-0.055, 0.009, 0], "spine shut");
    const flat = { foldHinge: 90 };
    // From the lower inner edge of the spine: the spine between the hides, then the leaf.
    const hinge: number = -0.055 + 0.00144;
    const upper = site("wallet", "rightFlap", flat);
    assertTriple(
      upper.at,
      [hinge - (0.018 - 2 * 0.00144) - (0.11 - 0.00144), half, 0],
      "upper flap open",
    );
    assertTriple(upper.out, [-1, 0, 0], "it looks to the other side");
    const spine = site("wallet", "spine", flat);
    assertTriple(spine.at, [hinge - (0.009 - 0.00144), 0, 0], "spine on the ground");
    assertTriple(spine.out, [0, -1, 0], "its outside is down");
    assertTriple(site("wallet", "leftFlap", flat).at, [0.055, half, 0], "lower flap stays");
  }));

test("opens the compartments of both leaves toward the front", () =>
  readObjects({ wallet: AutoMovieArchetypeWallet.part() }, ({ site }) => {
    // A bill of 3.78 mm of room lies on the hide, and a card on the liner over it.
    const [bill, card] = [0.00144 + 0.00378 / 2, 2 * 0.00144 + 0.00378 + 0.0009 / 2];
    for (const [name, y, z] of [
      ["billMouth", bill, 0.045],
      ["upperBillMouth", 0.018 - bill, 0.045],
      ["cardMouth", card, 0.027 - 0.009],
      ["upperCardMouth", 0.018 - card, 0.027 - 0.009],
    ] as const) {
      const mouth = site("wallet", name);
      assertTriple(mouth.at, [0.00072, y, z], name);
      assertTriple(mouth.out, [0, 0, 1], `${name} opens to the front`);
    }
  }));

test("draws the sizes of a wallet", () =>
  assertDrawnSizes((drawn) => AutoMovieArchetypeWallet.part(drawn), {
    width: {
      band: trialBand(0.09, 0.13),
      read: ({ site }) => site("leftFlap")[0] - site("spine")[0],
    },
    height: { band: trialBand(0.08, 0.1), read: ({ extent }) => extent.max.z - extent.min.z },
    thickness: { band: trialBand(0.014, 0.025), read: ({ extent }) => extent.max.y },
  }));

test("weighs a wallet of the reference size by its leather", () =>
  readObjects({ same: AutoMovieArchetypeWallet.part({ width: 0.11 }) }, ({ weigh }) => {
    const { mass } = weigh("same");
    assert.ok(Math.abs(mass - 0.08) <= 0.0008, `${mass} kg`);
  }));

test("separates the two card mouths by their leather and their measured gaps", () => {
  const leaves = {
    width: 0.12, height: 0.1, thickness: 0.02, leather: 0.0015,
    cardGap: 0.001, pocketHeight: 0.065, pocketDrop: 0.012, corner: 0.006,
    colors: { pocket: "#894a3b" },
  };
  readObjects({
    slim: AutoMovieArchetypeWallet.part({ ...leaves, seam: 0.002 }),
    broad: AutoMovieArchetypeWallet.part({ ...leaves, seam: 0.004 }),
  }, ({ site, weigh }) => {
    assertTriple(site("slim", "cardMouth").at, [0.00075, 0.008, 0.0205], "lower pocket");
    assertTriple(site("broad", "upperCardMouth").at, [0.00075, 0.012, 0.0205], "upper pocket");
    assert.ok(weigh("broad").mass > weigh("slim").mass);
  });
});
