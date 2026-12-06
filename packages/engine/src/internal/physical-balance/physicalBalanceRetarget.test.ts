import type { IAutoMoviePhysicalBalance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { physicalBalanceRetarget } from "./physicalBalanceRetarget";

describe("physicalBalanceRetarget", () => {
  const step = (
    bone: string,
    viable: boolean,
  ): NonNullable<IAutoMoviePhysicalBalance.IResult["step"]> => ({
    bone,
    target: { x: 0, y: 0, z: 0 },
    viable,
  });

  test("keeps an unloading limb's own step, even absent", () => {
    const own = step("left", false);
    const best = step("right", true);
    assert.equal(physicalBalanceRetarget({ unloading: true, own, best }), own);
    assert.equal(physicalBalanceRetarget({ unloading: true, best }), undefined);
  });

  test("takes the best step for a limb without its own", () => {
    const best = step("right", false);
    assert.equal(physicalBalanceRetarget({ unloading: false, best }), best);
  });

  test("takes a viable best over a non-viable own step", () => {
    const best = step("right", true);
    assert.equal(
      physicalBalanceRetarget({ unloading: false, own: step("left", false), best }),
      best,
    );
  });

  test("keeps a viable own step", () => {
    const own = step("left", true);
    assert.equal(
      physicalBalanceRetarget({ unloading: false, own, best: step("right", true) }),
      own,
    );
  });

  test("keeps a non-viable own step over a non-viable best", () => {
    const own = step("left", false);
    assert.equal(
      physicalBalanceRetarget({ unloading: false, own, best: step("right", false) }),
      own,
    );
  });
});
