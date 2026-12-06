import type { IAutoMovieMotionHumanBalance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isHumanBalanceKeepBetweenInstants } from "./isHumanBalanceKeepBetweenInstants";

describe("isHumanBalanceKeepBetweenInstants", () => {
  test("reads a keep without a window as bounded by instants", () => {
    const keep = { start: "ready", end: "relax" } as unknown as IAutoMovieMotionHumanBalance.IKeep<string>;
    assert.equal(isHumanBalanceKeepBetweenInstants(keep), true);
  });

  test("reads a keep with a window, even an empty one, as windowed", () => {
    const keep = { window: null } as unknown as IAutoMovieMotionHumanBalance.IKeepWindow;
    assert.equal(isHumanBalanceKeepBetweenInstants(keep), false);
  });
});
