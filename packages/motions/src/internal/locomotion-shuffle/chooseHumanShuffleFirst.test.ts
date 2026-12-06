import type { IAutoMovieMotionHumanFoot, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { IDENTITY } from "../reference-frames/IDENTITY";
import { ZERO } from "../reference-frames/ZERO";
import { chooseHumanShuffleFirst } from "./chooseHumanShuffleFirst";
import type { IHumanShuffle } from "./IHumanShuffle";

type Shuffle = Parameters<typeof chooseHumanShuffleFirst>[0];

function foot(ankle: IAutoMovieVector3): IAutoMovieMotionHumanFoot.IPlacement {
  return { ankle, rotation: IDENTITY };
}

/** Feet side by side, the left at +X, facing +Z. */
const SIDE_BY_SIDE: IHumanShuffle["entry"] = {
  left: foot({ x: 0.1, y: 0.08, z: 0 }),
  right: foot({ x: -0.1, y: 0.08, z: 0 }),
};

function shuffle(props: Partial<Shuffle>): Shuffle {
  return { entry: SIDE_BY_SIDE, yaw: 0, travel: ZERO, swap: false, ...props };
}

describe("chooseHumanShuffleFirst", () => {
  test("leads with the foot on the side the shuffle travels toward", () => {
    assert.equal(chooseHumanShuffleFirst(shuffle({ travel: { x: -0.5, y: 0, z: 0 } }), "left"), "right");
    assert.equal(chooseHumanShuffleFirst(shuffle({ travel: { x: 0.5, y: 0, z: 0 } }), "right"), "left");
  });

  test("leads in place with the foot farther along the facing", () => {
    const staggered: IHumanShuffle["entry"] = {
      left: SIDE_BY_SIDE.left,
      right: foot({ x: -0.1, y: 0.08, z: 0.2 }),
    };
    assert.equal(chooseHumanShuffleFirst(shuffle({ entry: staggered }), "left"), "right");
    // Facing -Z, the left foot is the farther one.
    assert.equal(chooseHumanShuffleFirst(shuffle({ entry: staggered, yaw: 180 }), "right"), "left");
  });

  test("moves the old rear foot first in a lead change", () => {
    assert.equal(chooseHumanShuffleFirst(shuffle({ swap: true }), "left"), "right");
    assert.equal(chooseHumanShuffleFirst(shuffle({ swap: true }), "right"), "left");
  });

  test("lands an airborne entry foot first, ahead of a lead change", () => {
    assert.equal(chooseHumanShuffleFirst(shuffle({ airborne: "left", swap: true }), "left"), "left");
  });

  test("moves the foot that is not the pivot, ahead of every other rule", () => {
    assert.equal(
      chooseHumanShuffleFirst(shuffle({ pivot: "left", airborne: "left" }), "left"),
      "right",
    );
  });
});
