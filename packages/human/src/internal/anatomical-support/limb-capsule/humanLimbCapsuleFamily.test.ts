import type { IAutoMovieHumanBindingLimb } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanLimbCapsuleFamily } from "./humanLimbCapsuleFamily";

describe("humanLimbCapsuleFamily", () => {
  test("lists a limb and its descendants depth first, each once", () => {
    const tip = limb("tip", []);
    const middle = limb("middle", [tip]);
    const side = limb("side", []);
    const root = limb("root", [middle, side]);
    assert.deepEqual(
      humanLimbCapsuleFamily(root).map((l: IAutoMovieHumanBindingLimb): string => l.bone),
      ["root", "middle", "tip", "side"],
    );
    assert.deepEqual(humanLimbCapsuleFamily(tip), [tip]);
  });
});

function limb(bone: string, kids: IAutoMovieHumanBindingLimb[]): IAutoMovieHumanBindingLimb {
  return {
    bone,
    slot: 0,
    parent: null,
    from: [0, 0, 0],
    to: [0, 1, 0],
    near: 1,
    far: 1,
    turn: 0,
    planes: [],
    lips: null,
    midline: 0,
    clear: null,
    side: 1,
    rivals: [],
    own: [],
    contest: 0,
    kids,
  };
}
