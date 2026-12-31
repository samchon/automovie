import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { assertRoundMass } from "../../../internal/test/parts/assertRoundMass";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeChopsticks } from "./AutoMovieArchetypeChopsticks";

// A stick lies on a round side, which is drawn by a polygon.
test("lays one chopstick or a pair on the origin with its mass", () => {
  assertObjectPart(AutoMovieArchetypeChopsticks.part({ kind: "single" }), {
    kg: 0.01,
    size: [0.006, 0.006, 0.24],
    tolerance: 1e-4,
  });
  assertObjectPart(AutoMovieArchetypeChopsticks.part(), {
    kg: 0.02,
    size: [0.012, undefined, undefined],
    tolerance: 1e-4,
  });
});

test.each([12, 20])("closes chopsticks that stand %d degrees open at their tips", (spread) =>
  readObjects({ pair: AutoMovieArchetypeChopsticks.part({ spread }) }, ({ site }) => {
    // The hand holds them 8 cm from the back, and the tips meet a radius before the end.
    const back: number = 0.237 - 0.08;
    const half: number = ((spread / 2) * Math.PI) / 180;
    const tip = (pinch: number): readonly [number, number, number] => {
      const { at, along } = site("pair", "index", { pinch });
      // The index presses half of the 6 cm grip ahead of the hold.
      return [0, 1, 2].map((axis) => at[axis]! + (back - 0.03) * along[axis]!) as [
        number,
        number,
        number,
      ];
    };
    // Shut, the upper stick ends beside the lower one, whose axis lies 3 mm up.
    assertTriple(tip(spread), [0.009, 0.003, 0.237], "shut");
    assertTriple(tip(0), [0.009, 0.003 + 2 * back * Math.sin(half), 0.237], "open");
    assertTriple(site("pair", "tips", { pinch: spread }).at, [0.003, 0.003, 0.237], "lower tip");
    assertTriple(site("pair", "grip", { pinch: spread }).at, [0, 0.003, 0.08], "hold");
  }),
);

test("weighs an author's own chopstick by its wood", () =>
  readObjects(
    { own: AutoMovieArchetypeChopsticks.part({ kind: "single", length: 0.3, diameter: 0.01 }) },
    ({ weigh }) => assertRoundMass(weigh("own").mass, 800 * Math.PI * 0.005 ** 2 * 0.3),
  ));

test.each([
  [0.08, 0.06],
  [0.11, 0.06],
  [0.11, 0.08],
] as const)("keeps the index ahead of a %d m hold over a %d m grip", (hold, gripLength) => {
  const pair = AutoMovieArchetypeChopsticks.part({ length: 0.3, diameter: 0.008, spread: 24, hold, gripLength });
  readObjects({ pair }, ({ site }) => {
    // Halfway through the pinch the upper stick is horizontal. The fixed pivot
    // is one lever back from the touching tips on the closed 12 degree slope.
    const back = 0.296 - hold;
    const lean = Math.PI / 15;
    const y = 0.004 + back * Math.sin(lean);
    const z = 0.296 - back * Math.cos(lean);
    for (const pinch of [0, 12, 24]) {
      const index = site("pair", "index", { pinch });
      const slope = (12 - pinch) * Math.PI / 180;
      assertTriple(index.out, [1, 0, 0], "index faces away from the other stick");
      assertTriple(index.along, [0, Math.sin(slope), Math.cos(slope)], "upper shaft");
      assertTriple(index.at, [
        0.012,
        y + gripLength / 2 * Math.sin(slope),
        z + gripLength / 2 * Math.cos(slope),
      ], "index contact");
      assertTriple(site("pair", "grip", { pinch }).at, [0, 0.004, hold], "fixed grip");
      const tip = site("pair", "tips", { pinch });
      assertTriple(tip.at, [0.004, 0.004, 0.296], "lower tip");
      assertTriple([
        index.at[0] - 0.004,
        index.at[1] + (back - gripLength / 2) * index.along[1] - tip.at[1],
        index.at[2] + (back - gripLength / 2) * index.along[2] - tip.at[2],
      ], [
        0.008,
        back * (Math.sin(lean) + Math.sin(slope)),
        back * (Math.cos(slope) - Math.cos(lean)),
      ], "upper tip relative to the lower axis");
    }
  });
});
