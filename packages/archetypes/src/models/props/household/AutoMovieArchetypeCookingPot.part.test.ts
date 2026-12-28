import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { assertRoundMass } from "../../../internal/test/parts/assertRoundMass";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart as Part } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeCookingPot as CookingPot } from "./AutoMovieArchetypeCookingPot";

/** A steel plate of 1.5 mm with a lip of 10 mm inside the pot, and a plastic knob, kilograms. */
const lidMass = (radius: number): number =>
  Math.PI *
  (7850 * (radius ** 2 * 0.0015 + ((radius - 0.0025) ** 2 - (radius - 0.004) ** 2) * 0.01) +
    925 * (0.0085 ** 2 * 0.014 + 0.017 ** 2 * 0.016));

/** What the plate, the stem and the knob add to the height of a pot, metres. */
const LID: number = 0.0015 + 0.014 + 0.016;

test.each([
  [{}, 1.1, 0.1],
  [{ lid: true }, 1.1 + lidMass(0.085), 0.1 + LID],
  [{ kind: "stockpot" }, 2.4, 0.1524],
  [{ kind: "stockpot", lid: true }, 2.4 + lidMass(0.1143), 0.1524 + LID],
] as const)("stands the pot %j at its size and mass", (params, kg, height) =>
  assertObjectPart(CookingPot.part(params), { kg, size: [undefined, height, undefined] }),
);

test("lifts the lid of a pot off its rim and leaves the pot", () =>
  readObjects({ pot: CookingPot.part({ lid: true, lift: 0.2 }) }, ({ site }) => {
    const knob: number = 0.1 + LID - 0.008;
    assertTriple(site("pot", "lidGrip").at, [0, knob, 0], "shut");
    assertTriple(site("pot", "lidGrip", { lid: 0.2 }).at, [0, knob + 0.2, 0], "lifted");
    assertTriple(site("pot", "edge", { lid: 0.2 }).at, [0, 0.1, 0], "rim");
    // The long tube stands out 18 cm from the wall, 25 mm under the rim.
    const { at, out, along } = site("pot", "grip", { lid: 0.2 });
    assertTriple(at, [0.085 + 0.09, 0.075, 0], "handle");
    assertTriple(out, [0, 1, 0], "handle from above");
    assertTriple(along, [1, 0, 0], "away from the pot");
  }));

test("carries a stockpot by a bar on either side", () =>
  readObjects({ pot: CookingPot.part({ kind: "stockpot" }) }, ({ site }) => {
    for (const [name, side] of [
      ["leftGrip", 1],
      ["rightGrip", -1],
    ] as const) {
      const { at, along } = site("pot", name);
      assertTriple(at, [side * (0.1143 + 0.03), 0.1274, 0], name);
      assertTriple(along, [0, 0, 1], `${name} runs beside the pot`);
    }
  }));

test("closes a pot with another lid at the foot of its lip", () => {
  const board: IAutoMoviePartLeaf = Part.leaf({
    element: {
      shape: { type: "box", width: 0.1, height: 0.02, depth: 0.1 },
      material: "wood",
      weight: { type: "measured", kg: 0.15 },
    },
    ports: { base: { frame: { xyz: [0, -0.01, 0], xyzw: [0, 0, 0, 1] }, accepts: "base" } },
    sites: {
      lidGrip: { frame: { xyz: [0, 0.01, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } },
    },
  });
  const own: IAutoMoviePartAssembly = CookingPot.lid({ diameter: 0.17 });
  readObjects(
    { board: CookingPot.part({ lid: board }), own: CookingPot.part({ lid: own }), lid: own },
    ({ site, weigh }) => {
      assertTriple(site("board", "lidGrip").at, [0, 0.09 + 0.02, 0], "board");
      assert.ok(Math.abs(weigh("board").mass - 1.25) <= 1e-9);
      assert.ok(Math.abs(weigh("own").mass - 1.1 - lidMass(0.085)) <= 1e-9);
      // Loose, the lid stands on its lip, and the underside of its plate meets the rim.
      const { at, out } = site("lid", "seat");
      assertTriple(at, [0, 0.01, 0], "seat");
      assertTriple(out, [0, -1, 0], "seat looks down");
    },
  );
});

test("weighs an author's own pot by its sheets", () =>
  readObjects(
    { pot: CookingPot.part({ diameter: 0.2, height: 0.12, wall: 0.002, matter: "aluminium" }) },
    ({ weigh }) => {
      const vessel: number = 0.1 ** 2 * 0.12 - 0.098 ** 2 * 0.117;
      // A tube 25 mm across of 1 mm sheet, 18 cm long and rooted in the wall.
      const handle: number = (0.0125 ** 2 - 0.0115 ** 2) * 0.182;
      assertRoundMass(weigh("pot").mass, 2712 * Math.PI * (vessel + handle));
    },
  ));
