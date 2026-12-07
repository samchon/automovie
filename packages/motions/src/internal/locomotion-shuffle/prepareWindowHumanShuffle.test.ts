import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import type { IHumanShuffle } from "./IHumanShuffle";
import { prepareWindowHumanShuffle } from "./prepareWindowHumanShuffle";

const identity = { x: 0, y: 0, z: 0, w: 1 };
const foot = { ankle: { x: 0.1, y: 0.08, z: 0 }, rotation: identity };

/** Steps of 0.8 s whose first foot lifts at 0.1 s and lands at 0.5 s. */
function shuffle(props: Partial<IHumanShuffle>): IHumanShuffle {
  return {
    entry: { left: foot, right: foot },
    yaw: 0,
    count: 3,
    travel: { x: 0.2, y: 0, z: 0 },
    turn: 0,
    swap: false,
    bearing: true,
    first: "left",
    drag: false,
    clearance: 0.03,
    lift: 0.1,
    land: 0.5,
    span: 0.8,
    end: 2.5,
    ...props,
  };
}

function spanNear(
  actual: { start: number; end: number },
  expected: { start: number; end: number },
): void {
  assert.ok(nclose(actual.start, expected.start, 1e-12));
  assert.ok(nclose(actual.end, expected.end, 1e-12));
}

describe("prepareWindowHumanShuffle", () => {
  test("moves the first foot from its lift to its landing in every step", () => {
    const window = prepareWindowHumanShuffle(shuffle({}), "left")!;
    spanNear(window(0), { start: 0.1, end: 0.5 });
    spanNear(window(2), { start: 1.7, end: 2.1 });
  });

  test("turns a pivot foot through a whole step from the lift", () => {
    const window = prepareWindowHumanShuffle(shuffle({ pivot: "right" }), "right")!;
    spanNear(window(1), { start: 0.9, end: 1.7 });
  });

  test("moves the trailing foot in its own window of each step", () => {
    const window = prepareWindowHumanShuffle(
      shuffle({ trail: { start: 0.4, end: 0.75 } }),
      "right",
    )!;
    spanNear(window(1), { start: 1.2, end: 1.55 });
  });

  test("keeps a trailing foot that has no window still", () => {
    assert.equal(prepareWindowHumanShuffle(shuffle({}), "right"), undefined);
  });
});
