import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { admitRise } from "./admitRise";

/** The closed bearing interval a level step admits, metres. */
const BEARING = { kind: "range", minimum: -0.1, maximum: 0.1, unit: "m" } as const;

/** The refusal `admitRise` throws for a rise and its named arrival. */
function refusal(rise: number, onto: string | undefined): AutoMovieMotionHumanRefusal {
  try {
    admitRise(rise, onto);
  } catch (error: unknown) {
    assert.ok(error instanceof AutoMovieMotionHumanRefusal);
    return error;
  }
  assert.fail(`a ${rise} m rise was admitted`);
}

describe("admitRise", () => {
  test("admits both ends of the bearing interval", () => {
    assert.equal(admitRise(-0.1, undefined), undefined);
    assert.equal(admitRise(0, "deck"), undefined);
    assert.equal(admitRise(0.1, "deck"), undefined);
  });

  test("refuses the first representable rise beyond either end", () => {
    // 0.1 lies in [2^-4, 2^-3), so its binary64 neighbours are 2^-56 apart.
    for (const rise of [0.1 + 2 ** -56, -0.1 - 2 ** -56])
      assert.deepEqual(refusal(rise, undefined).feasible, BEARING);
  });

  test("directs a rise onto the named support up a single riser", () => {
    const up: AutoMovieMotionHumanRefusal = refusal(0.101, "deck");
    assert.equal(up.kind, "base");
    assert.equal(up.axis, "to");
    assert.equal(up.value, 0.101);
    assert.deepEqual(up.feasible, BEARING);
    assert.equal(
      up.reason,
      "the arrival lies 0.101 m above the floor the step leaves: a step up, not a level step",
    );
    assert.equal(
      up.fix,
      "walk to the support's edge, then climb onto it with climbStairs: count 1, riser 0.101, direction up, on deck",
    );
  });

  test("directs a drop down an unnamed riser of the same height", () => {
    const down: AutoMovieMotionHumanRefusal = refusal(-0.101, undefined);
    assert.equal(down.value, -0.101);
    assert.equal(
      down.reason,
      "the arrival lies 0.101 m below the floor the step leaves: a step down, not a level step",
    );
    assert.equal(
      down.fix,
      "walk to the support's edge, then climb onto it with climbStairs: count 1, riser 0.101, direction down",
    );
  });
});
