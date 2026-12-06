import type { IAutoMovieMotionHumanBalance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { declared } from "./declared";

describe("declared", () => {
  // `declared` passes the window through untouched, so its fields do not matter.
  const window = { by: "hips" } as NonNullable<IAutoMovieMotionHumanBalance.Window>;

  test("declares the balance window only for params that ask for balance", () => {
    assert.deepEqual(declared({ balance: { by: "hips" } }, window), {
      balanceWindow: window,
    });
    assert.deepEqual(declared({}, window), {});
  });

  test("declares even an empty window for a balanced action", () => {
    assert.deepEqual(declared({ balance: { by: "trunk" } }, null), {
      balanceWindow: null,
    });
  });
});
