import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { assertPartColorChange } from "../../../internal/test/parts/assertPartColorChange";
import { assertRoundMass } from "../../../internal/test/parts/assertRoundMass";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeCookingPot } from "./AutoMovieArchetypeCookingPot";

test("sizes the loose pot lid inside the wall and stands it on the lip", () => {
  for (const [diameter, wall, lip, plate] of [
    [0.2, 0.002, 0.012, 0.002], [0.24, 0.004, 0.016, 0.003],
  ] as const) {
    const lid = AutoMovieArchetypeCookingPot.lid({ diameter, wall, lip, plate });
    readPartPieces(lid, (extent) => {
      const skirt = extent("lip");
      const disk = extent("plate");
      assertNear(skirt.y.low, 0, "stands on the lip");
      assertNear(skirt.y.high, lip, "lip depth");
      assertNear(disk.y.low, lip, "underside meets rim");
      assertNear(disk.y.size, plate, "sheet thickness");
      assertNear(disk.x.size, diameter, "covers the pot");
      assertNear(disk.x.high - wall - skirt.x.high, 0.001, "radial clearance");
    });
    readObjects({ lid }, ({ site }) => {
      assertTriple(site("lid", "seat").at, [0, lip, 0], "seat");
      assertTriple(site("lid", "lidGrip").at, [0, lip + plate + 0.022, 0], "knob center");
    });
  }
});

test("weighs the metal of a loose pot lid separately from its plastic knob", () => {
  const size = { diameter: 0.2, wall: 0.002, lip: 0.012, plate: 0.002 };
  readObjects({
    steel: AutoMovieArchetypeCookingPot.lid(size),
    light: AutoMovieArchetypeCookingPot.lid({ ...size, matter: "aluminium" }),
    weighed: AutoMovieArchetypeCookingPot.lid({ ...size, matter: "aluminium", kg: 0.28 }),
  }, ({ weigh, extent }) => {
    // A 100 mm radius disk and a 12 mm skirt of 96 mm mean radius.
    const metal = Math.PI * 0.002 * (0.1 * 0.1 + 2 * 0.096 * 0.012);
    assertNear(weigh("steel").mass - weigh("light").mass, (7850 - 2712) * metal, "metal alone");
    assertNear(weigh("weighed").mass, 0.28, "stated total");
    assert.deepEqual(extent("light"), extent("weighed"));
    assertTriple(weigh("weighed").centre, weigh("light").centre, "relative mass distribution");
  });
  for (const key of ["lid", "knob"] as const)
    assertPartColorChange((color) => AutoMovieArchetypeCookingPot.lid({ ...size, colors: { [key]: color } }));
});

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
  assertObjectPart(AutoMovieArchetypeCookingPot.part(params), { kg, size: [undefined, height, undefined] }),
);

test("lifts the lid of a pot off its rim and leaves the pot", () =>
  readObjects({ pot: AutoMovieArchetypeCookingPot.part({ lid: true, lift: 0.2 }) }, ({ site }) => {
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
  readObjects({ pot: AutoMovieArchetypeCookingPot.part({ kind: "stockpot" }) }, ({ site }) => {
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
  const board: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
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
  const own: IAutoMoviePartAssembly = AutoMovieArchetypeCookingPot.lid({ diameter: 0.17 });
  readObjects(
    { board: AutoMovieArchetypeCookingPot.part({ lid: board }), own: AutoMovieArchetypeCookingPot.part({ lid: own }), lid: own },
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
    { pot: AutoMovieArchetypeCookingPot.part({ diameter: 0.2, height: 0.12, wall: 0.002, matter: "aluminium" }) },
    ({ weigh }) => {
      const vessel: number = 0.1 ** 2 * 0.12 - 0.098 ** 2 * 0.117;
      // A tube 25 mm across of 1 mm sheet, 18 cm long and rooted in the wall.
      const handle: number = (0.0125 ** 2 - 0.0115 ** 2) * 0.182;
      assertRoundMass(weigh("pot").mass, 2712 * Math.PI * (vessel + handle));
    },
  ));

test.each(["saucepan", "stockpot"] as const)("fits the public lid to a resized %s through its whole lift", (kind) => {
  const stock = { diameter: 0.22, wall: 0.003, matter: "aluminium", colors: { knob: "#126684" } } as const;
  const params = { ...stock, kind, height: 0.14, lift: 0.12 };
  const supplied = AutoMovieArchetypeCookingPot.part({ ...params, lid: AutoMovieArchetypeCookingPot.lid(stock) });
  const fitted = AutoMovieArchetypeCookingPot.part({ ...params, lid: true });
  readObjects({ fitted, supplied }, ({ site, weigh, extent }) => {
    assert.deepEqual(weigh("fitted"), weigh("supplied"));
    assert.deepEqual(extent("fitted"), extent("supplied"));
    for (const lid of [0, 0.06, 0.12]) {
      const grip = site("fitted", "lidGrip", { lid });
      assert.deepEqual(grip, site("supplied", "lidGrip", { lid }));
      assertTriple(grip.at, [0, 0.1635 + lid, 0], "knob above the rim");
      assertTriple(site("fitted", "edge", { lid }).at, [0, 0.14, 0], "fixed pot");
    }
  });
});

test.each([[0.16, 0.024], [0.21, 0.024], [0.21, 0.03]] as const)(
  "a %d m saucepan handle of diameter %d seats one wall thickness into the pan",
  (handleLength, handleDiameter) => {
    const pan = AutoMovieArchetypeCookingPot.part({
      kind: "saucepan", diameter: 0.2, height: 0.12, wall: 0.004, handleLength, handleDiameter,
    });
    readPartPieces(pan, (extent) => {
      const tube = extent("handle");
      assertNear(tube.x.low, 0.096, "root in wall");
      assertNear(tube.x.high, 0.1 + handleLength, "outer end");
      assertNear(tube.y.size, handleDiameter, "outside diameter");
    });
    readObjects({ pan }, ({ site }) =>
      assertTriple(site("pan", "grip").at, [0.1 + handleLength / 2, 0.095, 0], "held length"));
  },
);
