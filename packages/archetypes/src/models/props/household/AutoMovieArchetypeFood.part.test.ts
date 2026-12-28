import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { assertRoundMass } from "../../../internal/test/parts/assertRoundMass";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeFood as Food } from "./AutoMovieArchetypeFood";

const INCH: number = 0.0254;

// The USDA states the widths and the masses of the apples and the mass of a drumstick. A stalk
// stands 15 mm out of an apple. Round flesh is drawn by polygons.
test.each([
  [{}, 0.6, [0.3, 0.08, 0.11]],
  [{ kind: "apple", model: "extraSmall" }, 0.101, [undefined, 2.5 * INCH + 0.015, undefined]],
  [{ kind: "apple", model: "small" }, 0.149, [undefined, 2.75 * INCH + 0.015, undefined]],
  [{ kind: "apple" }, 0.182, [undefined, 3 * INCH + 0.015, undefined]],
  [{ kind: "apple", model: "large" }, 0.223, [undefined, 3.25 * INCH + 0.015, undefined]],
  [{ kind: "drumstick" }, 0.13, [0.12, 0.045, 0.045]],
] as const)("lays the food %j on the origin at its size and mass", (params, kg, size) =>
  assertObjectPart(Food.part(params), { kg, size, tolerance: 2e-4 }),
);

test("tears one half of a loaf away and leaves the other in the hand", () => {
  assertObjectPart(Food.part({ tearTravel: 0.2 }), { kg: 0.6 });
  readObjects({ loaf: Food.part({ tearTravel: 0.2 }) }, ({ site }) => {
    assertTriple(site("loaf", "tearGrip").at, [0.075, 0.08, 0], "whole");
    assertTriple(site("loaf", "tearGrip", { tear: 0.2 }).at, [0.275, 0.08, 0], "torn");
    assertTriple(site("loaf", "supportGrip", { tear: 0.2 }).at, [-0.075, 0.08, 0], "held");
    const bite = site("loaf", "bite", { tear: 0.2 });
    assertTriple(bite.at, [-0.15, 0.04, 0], "end");
    assertTriple(bite.out, [-1, 0, 0], "to the mouth");
  });
});

test("holds a drumstick by its bone away from the bite", () =>
  readObjects({ leg: Food.part({ kind: "drumstick" }) }, ({ site }) => {
    assertTriple(site("leg", "grip").at, [0.045, 0.0225, 0], "bone");
    assertTriple(site("leg", "bite").at, [-0.06, 0.0225, 0], "meat");
  }));

test("weighs an author's own apple as much as water", () =>
  readObjects(
    { own: Food.part({ kind: "apple", diameter: 0.08, stalkLength: 0.01 }) },
    ({ weigh }) =>
      assertRoundMass(
        weigh("own").mass,
        Math.PI * (1000 * (4 / 3) * 0.04 ** 3 + 800 * 0.002 ** 2 * 0.01),
      ),
  ));
