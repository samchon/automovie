import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { requireStandingEntry } from "./requireStandingEntry";

describe("requireStandingEntry", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  test("admits a standing or an airborne entry", () => {
    requireStandingEntry(motionActionContext(body, {}, { base: { kind: "standing" } }));
    requireStandingEntry(motionActionContext(body, {}, { base: { kind: "airborne" } }));
  });

  test("refuses a grounded entry on another base", () => {
    for (const kind of ["kneeling", "lying"] as const)
      assert.throws(
        () => requireStandingEntry(motionActionContext(body, {}, { base: { kind } })),
        (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.value === kind,
        kind,
      );
  });
});
