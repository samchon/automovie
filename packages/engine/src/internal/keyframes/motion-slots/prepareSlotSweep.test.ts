import type { IAutoMovieMotionSlot } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareSlotSweep } from "./prepareSlotSweep";

function claim(start: number, end: number, weight?: number): IAutoMovieMotionSlot.IClaim {
  return {
    entity: "bench",
    site: "seat",
    role: "seat",
    holder: { entity: "ann" },
    start,
    end,
    ...(weight === undefined ? {} : { weight }),
  };
}

describe("prepareSlotSweep", () => {
  const slot = (capacity: number, load: number): IAutoMovieMotionSlot.ISlot => ({
    site: "seat",
    roles: ["seat"],
    capacity,
    load,
  });

  test("admits windows that only touch, since a closing goes before an opening", () => {
    const sweep = prepareSlotSweep(slot(1, 1));
    assert.equal(sweep([claim(1, 2), claim(0, 1), claim(2, 3)]), null);
    assert.equal(sweep([]), null);
  });

  test("refuses the open claims past capacity, the one beyond it last", () => {
    const later = claim(1, 3);
    const earlier = claim(0, 2);
    assert.deepEqual(prepareSlotSweep(slot(1, 10))([later, earlier]), {
      success: false,
      type: "capacity",
      conflicts: [earlier, later],
    });
  });

  test("refuses the open claims whose weights sum past the load", () => {
    const heavy = claim(0, 2, 0.75);
    const light = claim(1, 3, 0.5);
    const sweep = prepareSlotSweep(slot(2, 1));
    assert.deepEqual(sweep([heavy, light]), {
      success: false,
      type: "load",
      conflicts: [heavy, light],
    });
    // An unweighted claim adds nothing, and a sum at the load is admitted.
    assert.equal(sweep([heavy, claim(1, 3)]), null);
    assert.equal(sweep([heavy, claim(1, 3, 0.25)]), null);
  });
});
