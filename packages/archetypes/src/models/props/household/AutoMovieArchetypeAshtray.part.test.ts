import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { assertRoundMass } from "../../../internal/test/parts/assertRoundMass";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeAshtray } from "./AutoMovieArchetypeAshtray";

// The makers state the diameter, the height and the mass.
test.each([
  ["nachtmann", 0.258, 0.03],
  ["harris", 1.7, 0.035],
] as const)("stands the ashtray %s at its size and mass", (model, kg, height) =>
  assertObjectPart(AutoMovieArchetypeAshtray.part({ model }), { kg, size: [undefined, height, undefined] }),
);

test("rests a cigarette in every notch of an ashtray", () =>
  readObjects(
    { four: AutoMovieArchetypeAshtray.part(), three: AutoMovieArchetypeAshtray.part({ notches: { count: 3 } }) },
    ({ site, sites }) => {
      // Four notches lie between the axes, a quarter of the 25 mm wall deep, in a 5 mm wall.
      const side: number = 0.0475 * Math.SQRT1_2;
      const first = site("four", "rest-0");
      assertTriple(first.at, [side, 0.02375, side], "first notch");
      assertTriple(first.out, [0, 1, 0], "up");
      assertTriple(first.along, [Math.SQRT1_2, 0, Math.SQRT1_2], "out over the rim");
      assertTriple(site("four", "rest-2").at, [-side, 0.02375, -side], "opposite notch");
      if (sites("three").includes("rest-3")) throw new Error("a fourth rest without a notch");
      assertTriple(
        site("three", "rest-1").at,
        [-0.0475, 0.02375, 0],
        "the second of three notches",
      );
    },
  ));

test("weighs an author's own ashtray without the glass of its notches", () =>
  readObjects(
    {
      own: AutoMovieArchetypeAshtray.part({
        diameter: 0.12,
        height: 0.04,
        wall: 0.006,
        notches: { count: 3, turn: 20, depth: 0.5 },
      }),
    },
    ({ weigh }) => {
      // Half of the 34 mm above the floor is notched, over 60 of 360 degrees.
      const whole: number = 0.06 ** 2 * 0.023 - 0.054 ** 2 * 0.017;
      const notched: number = (300 / 360) * (0.06 ** 2 - 0.054 ** 2) * 0.017;
      assertRoundMass(weigh("own").mass, 2600 * Math.PI * (whole + notched));
    },
  ));

test("an uncut glass or ceramic rim has no notch sites and retains the entire wall", () => {
  const size = { diameter: 0.12, height: 0.04, wall: 0.006, notches: { count: 0 } };
  const glass = AutoMovieArchetypeAshtray.part({ ...size, matter: "glass" });
  const ceramic = AutoMovieArchetypeAshtray.part({ ...size, matter: "ceramic" });
  readObjects({ glass, ceramic }, ({ weigh, sites, site, extent }) => {
    assert.deepEqual(extent("glass"), extent("ceramic"));
    for (const [id, density] of [["glass", 2600], ["ceramic", 2400]] as const) {
      assert.deepEqual([...sites(id)].sort(), ["body", "edge", "inside", "leftGrip", "mouth", "rest", "rightGrip"]);
      assertTriple(site(id, "inside").at, [0, 0.006, 0], "floor");
      assertTriple(site(id, "edge").at, [0, 0.04, 0], "uncut wall");
      assertRoundMass(weigh(id).mass, density * Math.PI * (0.06 ** 2 * 0.04 - 0.054 ** 2 * 0.034));
    }
  });
});
