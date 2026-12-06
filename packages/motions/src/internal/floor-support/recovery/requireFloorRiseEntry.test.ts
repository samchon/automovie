import type { IAutoMovieMotionHumanBase, IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { requireFloorRiseEntry } from "./requireFloorRiseEntry";

describe("requireFloorRiseEntry", () => {
  test("admits a body down on the floor and returns its base", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const kind of ["lying", "kneeling", "crouched"] as const)
      assert.equal(requireFloorRiseEntry(motionActionContext(body, {}, { base: { kind } })), kind);
  });

  test("refuses a body standing, seated, hanging or leaning, offering the floor bases", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const base of [{ kind: "standing" }, { kind: "seated" }, { kind: "hanging" }, { kind: "leaning" }] as const satisfies readonly IAutoMovieMotionHumanBase[])
      assert.throws(
        () => requireFloorRiseEntry(motionActionContext(body, {}, { base })),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "base" &&
          error.axis === "base" &&
          error.value === base.kind &&
          error.feasible?.kind === "alternatives" &&
          error.feasible.values.join() === "lying,kneeling,crouched",
        base.kind,
      );
  });
});
