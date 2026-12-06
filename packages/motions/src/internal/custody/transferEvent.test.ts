import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { transferEvent } from "./transferEvent";

describe("transferEvent", () => {
  test("adds the transfer event when the act names none", () => {
    assert.deepEqual(transferEvent([{ name: "released", time: 2 }], "taken", 0.5), [{ name: "taken", time: 0.5 }]);
  });

  test("adds nothing when the act's own event sits at the transfer, within 1e-9 s", () => {
    assert.deepEqual(transferEvent([{ name: "taken", time: 0.5 }], "taken", 0.5 + 5e-10), []);
  });

  test("refuses an act event away from the transfer", () => {
    assert.throws(
      () => transferEvent([{ name: "released", time: 1 }], "released", 1.25),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal && error.axis === "time" && error.value === 1.25,
    );
  });
});
