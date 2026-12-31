import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeGardenTool } from "./AutoMovieArchetypeGardenTool";

test.each([
  ["handTrowel", 0.18, [0.075, 0.032, 0.305]],
  ["pruningShears", 0.25, [undefined, 0.014, 0.2]],
  ["seedling", 0.3, [0.09, undefined, 0.09]],
  ["seedlingPlug", 0.28, [undefined, undefined, undefined]],
  ["nurseryPot", 0.02, [0.09, 0.085, 0.09]],
] as const)("stands a %s on the ground at its size and mass", (kind, kg, size) =>
  assertObjectPart(AutoMovieArchetypeGardenTool.part({ kind }), { kg, size }),
);

test("opens the cutting blade with its own grip while the hook stands still", () =>
  readObjects({ shears: AutoMovieArchetypeGardenTool.part({ kind: "pruningShears", opening: 30 }) }, ({ site }) => {
    // Each grip is held 115 % of the spread of 18 mm aside and 90 mm behind the bolt.
    for (const pivot of [0, 30]) {
      const turn: number = (pivot * Math.PI) / 180;
      const [cosine, sine] = [Math.cos(turn), Math.sin(turn)];
      assertTriple(site("shears", "lowerGrip", { pivot }).at, [0.0207, 0.007, -0.09], "hook's grip");
      assertTriple(
        site("shears", "upperGrip", { pivot }).at,
        [-0.0207 * cosine - 0.09 * sine, 0.007, 0.0207 * sine - 0.09 * cosine],
        "blade's grip",
      );
      assertTriple(
        site("shears", "blade", { pivot }).at,
        [0.00432 * cosine + 0.06 * sine, 0.0085, 0.06 * cosine - 0.00432 * sine],
        "point",
      );
    }
  }));

test("plants the same root ball in a pot and out of it", () =>
  readObjects(
    {
      pot: AutoMovieArchetypeGardenTool.part({ kind: "nurseryPot", potHeight: 0.1, potWall: 0.002 }),
      seedling: AutoMovieArchetypeGardenTool.part({ kind: "seedling", potHeight: 0.1, potWall: 0.002 }),
      plug: AutoMovieArchetypeGardenTool.part({ kind: "seedlingPlug" }),
    },
    ({ site }) => {
      assertTriple(site("pot", "potInside").at, [0, 0.002, 0], "floor");
      // The soil reaches the foot of the rim, 85 % up the pot.
      assertTriple(site("seedling", "rootball").at, [0, 0.085, 0], "soil in the pot");
      assertTriple(site("seedling", "pot").at, [0, (0.002 + 0.085) / 2, 0], "hold round the pot");
      assertTriple(site("plug", "rootball").at, [0, 0.07, 0], "soil of the plug");
      // The fingers hold the lower 60 % of a stem of 90 mm.
      assertTriple(site("plug", "stem").at, [0, 0.07 + 0.027, 0], "stem");
    },
  ));
