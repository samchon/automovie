import { test } from "vitest";

import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { assertRoundMass } from "../../../internal/test/parts/assertRoundMass";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeFood } from "./AutoMovieArchetypeFood";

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
  assertObjectPart(AutoMovieArchetypeFood.part(params), { kg, size, tolerance: 2e-4 }),
);

test("tears one half of a loaf away and leaves the other in the hand", () => {
  assertObjectPart(AutoMovieArchetypeFood.part({ tearTravel: 0.2 }), { kg: 0.6 });
  readObjects({ loaf: AutoMovieArchetypeFood.part({ tearTravel: 0.2 }) }, ({ site }) => {
    assertTriple(site("loaf", "tearGrip").at, [0.075, 0.08, 0], "whole");
    assertTriple(site("loaf", "tearGrip", { tear: 0.2 }).at, [0.275, 0.08, 0], "torn");
    assertTriple(site("loaf", "supportGrip", { tear: 0.2 }).at, [-0.075, 0.08, 0], "held");
    const bite = site("loaf", "bite", { tear: 0.2 });
    assertTriple(bite.at, [-0.15, 0.04, 0], "end");
    assertTriple(bite.out, [-1, 0, 0], "to the mouth");
  });
});

test("holds a drumstick by its bone away from the bite", () =>
  readObjects({ leg: AutoMovieArchetypeFood.part({ kind: "drumstick" }) }, ({ site }) => {
    assertTriple(site("leg", "grip").at, [0.045, 0.0225, 0], "bone");
    assertTriple(site("leg", "bite").at, [-0.06, 0.0225, 0], "meat");
  }));

test("weighs an author's own apple as much as water", () =>
  readObjects(
    { own: AutoMovieArchetypeFood.part({ kind: "apple", diameter: 0.08, stalkLength: 0.01 }) },
    ({ weigh }) =>
      assertRoundMass(
        weigh("own").mass,
        Math.PI * (1000 * (4 / 3) * 0.04 ** 3 + 800 * 0.002 ** 2 * 0.01),
      ),
  ));

test("length, height and width set the two halves of the loaf independently", () => {
  for (const [length, height, width] of [
    [0.2, 0.08, 0.1], [0.24, 0.08, 0.1], [0.24, 0.09, 0.1], [0.24, 0.09, 0.12],
  ] as const) {
    const loaf = AutoMovieArchetypeFood.part({ kind: "bread", length, height, width, tearTravel: 0.08 });
    readObjects({ loaf }, ({ extent, site }) => {
      const { min, max } = extent("loaf");
      assertTriple([max.x - min.x, max.y - min.y, max.z - min.z], [length, height, width], "loaf");
      for (const tear of [0, 0.04, 0.08]) {
        assertTriple(site("loaf", "supportGrip", { tear }).at, [-length / 4, height, 0], "support");
        assertTriple(site("loaf", "tearGrip", { tear }).at, [length / 4 + tear, height, 0], "torn end");
      }
    });
    readPart(loaf, (held) => held.refuses({ tear: 0.081 }));
  }
});

test("a stalk and a knuckle retain their own diameters and lengths", () => {
  for (const stalkDiameter of [0.002, 0.003])
    readPartPieces(AutoMovieArchetypeFood.part({ kind: "apple", stalkLength: 0.018, stalkDiameter }), (extent) => {
      const stalk = extent("stalk");
      assertNear(stalk.x.size, stalkDiameter, "stalk diameter");
      assertNear(stalk.y.size, 0.018, "stalk length");
    });
  for (const [knuckleLength, knuckleDiameter] of [[0.04, 0.012], [0.05, 0.012], [0.05, 0.015]] as const) {
    const leg = AutoMovieArchetypeFood.part({ kind: "drumstick", length: 0.16, diameter: 0.05, knuckleLength, knuckleDiameter });
    readPartPieces(leg, (extent) => {
      const bone = extent("knuckle");
      assertNear(bone.x.size, knuckleLength, "bare length");
      assertNear(bone.y.size, knuckleDiameter, "bare diameter");
    });
    readObjects({ leg }, ({ site }) =>
      assertTriple(site("leg", "grip").at, [0.08 - knuckleLength / 2, 0.025, 0], "hand on bone"));
  }
});
