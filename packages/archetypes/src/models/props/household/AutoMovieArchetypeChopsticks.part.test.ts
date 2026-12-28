import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { assertRoundMass } from "../../../internal/test/parts/assertRoundMass";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeChopsticks as Chopsticks } from "./AutoMovieArchetypeChopsticks";

// A stick lies on a round side, which is drawn by a polygon.
test("lays one chopstick or a pair on the origin with its mass", () => {
  assertObjectPart(Chopsticks.part({ kind: "single" }), {
    kg: 0.01,
    size: [0.006, 0.006, 0.24],
    tolerance: 1e-4,
  });
  assertObjectPart(Chopsticks.part(), {
    kg: 0.02,
    size: [0.012, undefined, undefined],
    tolerance: 1e-4,
  });
});

test.each([12, 20])("closes chopsticks that stand %d degrees open at their tips", (spread) =>
  readObjects({ pair: Chopsticks.part({ spread }) }, ({ site }) => {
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
    { own: Chopsticks.part({ kind: "single", length: 0.3, diameter: 0.01 }) },
    ({ weigh }) => assertRoundMass(weigh("own").mass, 800 * Math.PI * 0.005 ** 2 * 0.3),
  ));
