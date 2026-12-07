import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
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
