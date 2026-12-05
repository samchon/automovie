import type { IAutoMovieHumanBindingLimb } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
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
  return { bone, kids } as unknown as IAutoMovieHumanBindingLimb;
}
