import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { MATTER_DENSITIES } from "../../internal/object-parts/MATTER_DENSITIES";
import { bodyGrip } from "../../internal/object-parts/bodyGrip";
import { boxPiece } from "../../internal/object-parts/boxPiece";
import { declareObjectPart } from "../../internal/object-parts/declareObjectPart";
import { rodPiece } from "../../internal/object-parts/rodPiece";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePolearm } from "./AutoMovieArchetypePolearm";

/** A spear's shaft of 2.5 m by 2 cm. */
const SHAFT_KG: number = MATTER_DENSITIES.wood * Math.PI * 0.01 * 0.01 * 2.5;

// The heads of the Met and of Museum Wales, and the Royal Armouries' lance.
test.each([
  ["staff", AutoMovieArchetypePolearm.part({ kind: "staff" }), 1.4, 2.25],
  ["spear with the Met's head", AutoMovieArchetypePolearm.part(), SHAFT_KG + 0.444, 2.5 + 0.54],
  ["spear with the Welsh head", AutoMovieArchetypePolearm.part({ model: "walesIron" }), SHAFT_KG + 0.1417, 2.5 + 0.362],
  ["lance", AutoMovieArchetypePolearm.part({ kind: "lance" }), 2.19, 2.76],
] as const)("stands the %s on its butt at its record's size and mass", (_, part, kg, height) =>
  assertObjectPart(part, { kg, size: [undefined, height, undefined] }),
);

test("gives each polearm every place of its create", () => {
  const both = ["butt", "point", "shaftGrip", "tip"];
  for (const [name, part, sites] of [
    ["staff", AutoMovieArchetypePolearm.part({ kind: "staff" }), both],
    ["spear", AutoMovieArchetypePolearm.part(), both],
    ["spear held by one hand", AutoMovieArchetypePolearm.part({ gripHeight: 1.4 }), [...both, "grip"]],
    ["lance", AutoMovieArchetypePolearm.part({ kind: "lance" }), [...both, "grip"]],
  ] as const) {
    assert.deepEqual(Object.keys(part.sites!).sort(), [...sites].sort(), name);
    assert.deepEqual(Object.keys(part.controls ?? {}), [], name);
  }
});

test("couches a lance behind its balance and keeps its length under any head", () =>
  readObjects(
    {
      lance: AutoMovieArchetypePolearm.part({ kind: "lance" }),
      longer: AutoMovieArchetypePolearm.part({ kind: "lance", headLength: 0.277 }),
      ahead: AutoMovieArchetypePolearm.part({ kind: "lance", gripHeight: 1 }),
    },
    ({ site, weigh }) => {
      assertTriple(site("lance", "tip").at, [0, 2.76, 0], "tip");
      assertTriple(site("longer", "tip").at, [0, 2.76, 0], "tip of a longer head");
      const grip = site("lance", "grip");
      assertTriple(grip.at, [0, 1.26, 0], "the middle of the shaft");
      assertTriple(grip.out, [0, 0, -1], "palm");
      assertTriple(grip.along, [0, 1, 0], "thumb toward the point");
      assert.ok(weigh("lance").centre[1] > 1.26 + 0.05, "the point goes ahead of the hand");
      assertTriple(site("ahead", "grip").at, [0, 1, 0], "stated grip");
    },
  ));

test("weighs a changed polearm by its matter and its head's mass", () =>
  readObjects(
    {
      stated: AutoMovieArchetypePolearm.part({ diameter: 0.03, kg: 2 }),
      light: AutoMovieArchetypePolearm.part({ headMass: 0.3 }),
      heavy: AutoMovieArchetypePolearm.part({ headMass: 0.6 }),
      thicker: AutoMovieArchetypePolearm.part({ kind: "staff", diameter: 0.04 }),
      own: AutoMovieArchetypePolearm.part({ headWidth: 0.048 }),
    },
    ({ weigh }) => {
      const near = (id: string, kg: number, tolerance: number = 1e-9): void => {
        const { mass } = weigh(id);
        assert.ok(Math.abs(mass - kg) <= tolerance, `${id}: ${mass} kg`);
      };
      near("stated", 2);
      near("light", SHAFT_KG + 0.3);
      near("heavy", SHAFT_KG + 0.6);
      assert.ok(weigh("heavy").centre[1] > weigh("light").centre[1] + 0.2, "balance");
      near("thicker", MATTER_DENSITIES.wood * Math.PI * 0.02 * 0.02 * 2.25);
      // The matter of the Met's head comes to its recorded 444 g within a tenth.
      near("own", SHAFT_KG + 0.444, 0.0444);
    },
  ));

test("takes another shaft and another head for a spear", () => {
  const handle: IAutoMoviePartAssembly = declareObjectPart({
    pieces: { rod: rodPiece(0.012, 2, { matter: "wood", at: [0, 1, 0], kg: 0.5 }) },
    sites: {
      shaftGrip: bodyGrip([0, 1, 0], "y-z", 2, 0.012, { matter: "wood" }),
      butt: { at: [0, 2, 0], surface: { type: "point" } },
    },
  });
  const head: IAutoMoviePartAssembly = declareObjectPart({
    pieces: { ball: boxPiece([0.04, 0.05, 0.04], { matter: "rubber", at: [0, 0.025, 0], kg: 0.1 }) },
    sites: {
      tip: { at: [0, 0.05, 0], surface: { type: "point" } },
      point: { at: [0, 0.05, 0], surface: { type: "point" } },
    },
  });
  readObjects({ practice: AutoMovieArchetypePolearm.part({ length: 2, handle, head }) }, ({ site, weigh, extent }) => {
    assert.ok(Math.abs(weigh("practice").mass - 0.6) <= 1e-9);
    assertTriple(site("practice", "tip").at, [0, 2.05, 0], "tip");
    assertTriple(site("practice", "butt").at, [0, 0, 0], "butt");
    assertTriple(site("practice", "butt").out, [0, -1, 0], "down");
    assert.ok(Math.abs(extent("practice").min.y) <= 1e-6);
  });
});
