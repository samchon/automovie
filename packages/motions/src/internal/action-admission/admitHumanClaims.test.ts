import type { IAutoMovieMotionSlot } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { admitHumanClaims } from "./admitHumanClaims";

test("admits one slot claimed by two parts at times that only touch", () => {
  assert.doesNotThrow(() =>
    admitHumanClaims([
      prepareHumanPart({}),
      prepareHumanPart({ claims: [claim("cup", "handle", 0, 1)] }),
      prepareHumanPart({
        claims: [claim("cup", "handle", 1, 2), claim("chair", "seat", 0, 2)],
      }),
    ]),
  );
});

test("refuses a slot two parts claim at overlapping times as an affordance", () => {
  assert.throws(
    () =>
      admitHumanClaims([
        prepareHumanPart({}),
        prepareHumanPart({ claims: [claim("cup", "handle", 0, 1)] }),
        prepareHumanPart({
          claims: [claim("chair", "seat", 0, 2), claim("cup", "handle", 0.5, 1.5)],
        }),
      ]),
    {
      name: "HumanRefusal",
      kind: "affordance",
      axis: "parts[1].claims[1]",
      value: "cup.handle",
    },
  );
});

/** The performer's right hand gripping an entity's site over a window. */
function claim(
  entity: string,
  site: string,
  start: number,
  end: number,
): IAutoMovieMotionSlot.IClaim {
  return {
    entity,
    site,
    role: "grip",
    holder: { entity: "a", effector: "rightHand" },
    start,
    end,
  };
}
