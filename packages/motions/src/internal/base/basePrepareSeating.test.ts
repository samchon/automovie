import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSeated,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";

/** An incomplete arm path cannot establish a seat contact or a seated hold. */
test("a refused mount reports the arm constraint before publishing the seating clock", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, {
    at: { x: 0.25, y: 0, z: 0.2 },
  });
  const seat: IAutoMovieMotionHumanSeated.ISeat = {
    at: { x: 0, y: 0.8, z: 0 },
    yaw: 0,
    depth: 0.35,
    astride: true,
  };
  // One film frame cannot accommodate the swing onto the saddle and the
  // hands' travel from hanging to the moving thighs.
  const seated: number = 1 / 24;
  const result: ReturnType<typeof AutoMovieMotionHumanBase.prepareSeating> =
    AutoMovieMotionHumanBase.prepareSeating(context, { seat }, { seated, end: seated + 0.1 });
  const finding: IAutoMovieMotionError = readMotionFinding(result);
  assert.equal(finding.kind, "reach");
  assert.ok(finding.axis === "region" || finding.axis === "duration", finding.reason);
  assert.ok(result.value === null || !("times" in result.value));
});
