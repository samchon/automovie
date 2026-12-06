import type { IAutoMovieMotionHumanBearing } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareWeight } from "./prepareWeight";

describe("prepareWeight", () => {
  const times: Record<string, number> = { lean: 0, lift: 1, lower: 3, free: 4 };
  const asked: string[] = [];
  // The weight reads only the couple's instants and the phases' ratio between two of them.
  const couple = (fields: object): IAutoMovieMotionHumanBearing.ICouple<string> =>
    ({
      phases: {
        ratio: (from: string, to: string) => {
          asked.push(`${from}-${to}`);
          return (t: number): number => (t - times[from]!) / (times[to]! - times[from]!);
        },
      },
      start: "lift",
      end: "lower",
      ...fields,
    }) as unknown as IAutoMovieMotionHumanBearing.ICouple<string>;
  const window = { reach: 0, start: 1, end: 3, back: 4 };

  test("takes the weight up on the reach, bears it whole, then gives it back", () => {
    const weight = prepareWeight(couple({ reach: "lean", back: "free" }), window, 10);
    assert.equal(weight(0.5), 0.5);
    assert.equal(weight(1), 1);
    assert.equal(weight(2.9), 1);
    assert.equal(weight(3.5), 0.5);
  });

  test("bears nothing outside the held window", () => {
    const weight = prepareWeight(couple({ reach: "lean", back: "free" }), window, 10);
    assert.equal(weight(-0.5), 0);
    assert.equal(weight(4), 0);
  });

  test("bears the whole weight to the end when it never gives it back", () => {
    const weight = prepareWeight(couple({ reach: "lean" }), { ...window, back: 3 }, 3);
    assert.equal(weight(2.5), 1);
    assert.equal(weight(5), 1);
  });

  test("reaches from the start and gives back to the end when the couple names neither", () => {
    asked.length = 0;
    prepareWeight(couple({}), window, 10);
    assert.deepEqual(asked, ["lift-lift", "lower-lower"]);
  });
});
