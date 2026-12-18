import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { admitHumanEntryRequirement } from "./admitHumanEntryRequirement";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("admitHumanEntryRequirement", (): void => {
  test("admits a standing entry that holds every given field", async () => {
    const standing: IAutoMovieMotionHumanActionContext = motionActionContext(await BODY, {});
    assert.equal(
      admitHumanEntryRequirement(standing, {
        base: ["standing"],
        planted: ["left", "right"],
        free: ["left", "right"],
      }, 1).success,
      true,
    );
  });

  test("refuses each field that does not hold, every one reported", async () => {
    const standing: IAutoMovieMotionHumanActionContext = motionActionContext(await BODY, {});
    const entry: IAutoMovieMotionHumanActionContext = {
      ...standing,
      entry: { ...standing.entry, holds: { ...standing.entry.holds, right: "cup" } },
    };
    const refused = admitHumanEntryRequirement(entry, {
      base: "seated",
      free: ["right"],
      held: [{ prop: "book" }],
    }, 1);
    assert.equal(refused.success, false);
    assert.deepEqual(
      refused.success ? [] : refused.errors.map((error) => error.axis),
      ["base", "require.free[0]", "require.held[0].prop"],
    );
  });
});
