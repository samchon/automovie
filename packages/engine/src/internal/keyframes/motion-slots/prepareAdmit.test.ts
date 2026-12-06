import type { IAutoMovieMotionSlot } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareAdmit } from "./prepareAdmit";

function claim(
  entity: string,
  site: string,
  role: IAutoMovieMotionSlot.Role,
  start: number,
  end: number,
): IAutoMovieMotionSlot.IClaim {
  return { entity, site, role, holder: { entity: "ann" }, start, end };
}

describe("prepareAdmit", () => {
  const admit = prepareAdmit([
    { entity: "bench", slot: { site: "seat", roles: ["seat"], capacity: 1, load: 1 } },
    { entity: "bench", slot: { site: "back", roles: ["back", "lean"], capacity: 2, load: 1 } },
  ]);

  test("admits claims within every slot's capacity", () => {
    assert.deepEqual(
      admit([
        claim("bench", "seat", "seat", 0, 1),
        claim("bench", "back", "lean", 0, 2),
        claim("bench", "seat", "seat", 1, 2),
        claim("bench", "back", "back", 1, 3),
      ]),
      { success: true },
    );
  });

  test("refuses an undeclared slot and a role the slot does not take", () => {
    for (const refused of [
      claim("chair", "seat", "seat", 0, 1),
      claim("bench", "arm", "grip", 0, 1),
      claim("bench", "seat", "lean", 0, 1),
    ])
      assert.deepEqual(admit([claim("bench", "seat", "seat", 0, 1), refused]), {
        success: false,
        type: "role",
        claim: refused,
      });
  });

  test("returns the first refusal in slot declaration order", () => {
    const backs = [0, 1, 2].map((index) => claim("bench", "back", "back", index / 4, 1));
    const seats = [0, 1].map((index) => claim("bench", "seat", "seat", index / 4, 1));
    // Each slot overflows; the seat is declared first, so its refusal wins.
    assert.deepEqual(admit([...backs, ...seats]), {
      success: false,
      type: "capacity",
      conflicts: seats,
    });
    assert.deepEqual(admit(backs), { success: false, type: "capacity", conflicts: backs });
  });
});
