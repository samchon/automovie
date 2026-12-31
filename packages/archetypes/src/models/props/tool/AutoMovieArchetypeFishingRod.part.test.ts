import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeFishingRod } from "./AutoMovieArchetypeFishingRod";

// The maker lists its rods as 6, 7 and 9 feet.
test.each([
  ["NJX602MLFS", 0.106, 1.83],
  ["NJX702MLFS", 0.131, 2.13],
  ["NJX902MLFS", 0.178, 2.74],
] as const)("stands the maker's rod %s at its length and mass", (model, kg, length) =>
  assertObjectPart(AutoMovieArchetypeFishingRod.part({ model }), { kg, size: [0.035, length, 0.035] }),
);

test("bends the blank in equal turns to either side", () =>
  readObjects({ rod: AutoMovieArchetypeFishingRod.part({ length: 2.12, bend: 20 }) }, ({ site }) => {
    // Four links of half a metre over a grip of 12 cm.
    for (const bend of [-20, 0, 12, 20]) {
      const tip: [number, number, number] = [0, 0.12, 0];
      for (const link of [1, 2, 3, 4]) {
        const turn: number = (link * bend * Math.PI) / 180;
        tip[1] += 0.5 * Math.cos(turn);
        tip[2] += 0.5 * Math.sin(turn);
      }
      assertTriple(site("rod", "tip", { bend }).at, tip, `tip at ${bend}`);
      assertTriple(site("rod", "grip", { bend }).at, [0, 0.06, 0], "grip");
    }
  }));
