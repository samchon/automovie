import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareAuthoredHumanPhaseSequence } from "../phase-clock/prepareAuthoredHumanPhaseSequence";
import { prepareHeldBase } from "./prepareHeldBase";

describe("prepareHeldBase", () => {
  test("holds an admitted base through the phase duration and refuses a mismatched entry base", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const kneeling = motionActionContext(body, {}, { base: { kind: "kneeling" } });
    const phases = prepareAuthoredHumanPhaseSequence(kneeling, {
      phases: [{ name: "hold", length: 2, fixed: true, event: false }],
    });

    const part: IAutoMovieMotionHumanPreparedPart = prepareHeldBase(
      kneeling,
      { phases },
      "kneeling",
    );
    assert.ok((part.tracks?.length ?? 0) > 0);
    for (const track of part.tracks ?? []) {
      assert.equal(track.start, 0);
      assert.equal(track.end, 2);
    }

    const standing = motionActionContext(body, {}, { base: { kind: "standing" } });
    assert.throws(
      () => prepareHeldBase(standing, { phases }, "lying"),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "base" &&
        error.axis === "base",
    );
  });
});
