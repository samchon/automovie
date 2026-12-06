import type { AutoMovieHumanSide, IAutoMovieMotionHumanFoot } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { Feet } from "../body-kinematics/dive/Feet";
import type { Lift } from "../body-kinematics/dive/Lift";
import { diveLift } from "./diveLift";

/** Feet that carry each side's roll in the ankle's x, for a synthetic excess. */
function rolled(lift: Lift): Feet {
  function placed(side: AutoMovieHumanSide): IAutoMovieMotionHumanFoot.IPlacement {
    return { ankle: { x: lift[side], y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  }
  return { left: placed("left"), right: placed("right") };
}

/** A dorsiflexion excess falling linearly with the roll: `a - b * roll`. */
function linear(a: Lift, b: Lift): (on?: Feet) => Lift {
  return (on?: Feet): Lift => ({
    left: a.left - b.left * (on?.left.ankle.x ?? 0),
    right: a.right - b.right * (on?.right.ankle.x ?? 0),
  });
}

describe("diveLift", () => {
  test("reaches a linear excess's root, a / b, by one secant step per side", () => {
    const lift: Lift = diveLift({
      kind: "dive",
      excess: linear({ left: 10, right: 6 }, { left: 0.5, right: 0.75 }),
      rolled,
    });
    assert.deepEqual(lift, { left: 20, right: 8 });
  });

  test("rolls no foot whose flat take-off is within the unloaded limit", () => {
    const lift: Lift = diveLift({
      kind: "dive",
      excess: linear({ left: -1, right: 0 }, { left: 0.5, right: 0.5 }),
      rolled,
    });
    assert.deepEqual(lift, { left: 0, right: 0 });
  });

  test("keeps a slide's feet flat on the floor", () => {
    let reads: number = 0;
    const lift: Lift = diveLift({
      kind: "slide",
      excess: (on?: Feet): Lift => {
        ++reads;
        return linear({ left: 10, right: 6 }, { left: 0.5, right: 0.5 })(on);
      },
      rolled,
    });
    assert.deepEqual(lift, { left: 0, right: 0 });
    assert.equal(reads, 0);
  });
});
