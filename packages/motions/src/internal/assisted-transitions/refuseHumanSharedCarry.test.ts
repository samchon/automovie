import type { IAutoMovieMotionHumanSharedCarry } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { refuseHumanSharedCarry } from "./refuseHumanSharedCarry";

describe("refuseHumanSharedCarry", () => {
  test("refuses the episode's prop as a parameter with the given reason", () => {
    // The refusal reads only the episode's prop.
    const episode = { prop: "table" } as IAutoMovieMotionHumanSharedCarry.IPreparedEpisode;
    assert.throws(
      () => refuseHumanSharedCarry(episode, "the carriers lift at different seconds"),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "sharedCarry.table" &&
        error.value === "table" &&
        error.reason === "the carriers lift at different seconds" &&
        error.fix ===
          "prepare the same rigid episode and place its declared material roles",
    );
  });
});
