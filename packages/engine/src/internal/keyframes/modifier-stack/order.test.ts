import type { IAutoMovieMotionModifier } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { order } from "./order";

describe("order", () => {
  test("sorts by stage and keeps the given order within a stage", () => {
    const modifiers: { stage: IAutoMovieMotionModifier.Stage; name: string }[] = [
      { stage: "contact", name: "plant" },
      { stage: "warp", name: "align" },
      { stage: "aim", name: "look" },
      { stage: "contact", name: "grip" },
      { stage: "balance", name: "shift" },
      { stage: "aim", name: "turn" },
    ];
    assert.deepEqual(
      order(modifiers).map(({ name }) => name),
      ["align", "shift", "look", "turn", "plant", "grip"],
    );
    // The input stays in the act's order.
    assert.equal(modifiers[0]!.name, "plant");
  });
});
