import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IHumanShuffle } from "./IHumanShuffle";
import { prepareWindowHumanShuffle } from "./prepareWindowHumanShuffle";

/** Steps of 0.8 s whose first foot lifts at 0.1 s and lands at 0.5 s. */
function shuffle(props: Partial<IHumanShuffle>): IHumanShuffle {
  return { lift: 0.1, land: 0.5, span: 0.8, first: "left", ...props } as IHumanShuffle;
}

describe("prepareWindowHumanShuffle", () => {
  test("moves the first foot from its lift to its landing in every step", () => {
    const window = prepareWindowHumanShuffle(shuffle({}), "left")!;
    assert.deepEqual(window(0), { start: 0.1, end: 0.5 });
    assert.deepEqual(window(2), { start: 1.7, end: 2.1 });
  });

  test("turns a pivot foot through a whole step from the lift", () => {
    const window = prepareWindowHumanShuffle(shuffle({ pivot: "right" }), "right")!;
    assert.deepEqual(window(1), { start: 0.9, end: 1.7 });
  });

  test("moves the trailing foot in its own window of each step", () => {
    const window = prepareWindowHumanShuffle(
      shuffle({ trail: { start: 0.4, end: 0.75 } }),
      "right",
    )!;
    assert.deepEqual(window(1), { start: 1.2, end: 1.55 });
  });

  test("keeps a trailing foot that has no window still", () => {
    assert.equal(prepareWindowHumanShuffle(shuffle({}), "right"), undefined);
  });
});
