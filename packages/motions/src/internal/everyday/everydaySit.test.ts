import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPrepared } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { UPPER_BODY_YIELDS } from "../entry-support/UPPER_BODY_YIELDS";
import { interrupts as sitInterrupts } from "../seated-placement/sit/interrupts";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { everydaySit } from "./everydaySit";

describe("everydaySit", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const seatHeight: number = body.measure.ankleHeight + body.measure.shank - body.measure.thighRadius;
  const seatZ: number = body.rest[AutoMovieCoreBoneIndex.leftFoot]!.z - 0.1;

  test("publishes the shared seat cuts and upper-body yields on a seated ending", () => {
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(everydaySit(
      motionActionContext(body, { seat: { at: { x: 0, y: seatHeight, z: seatZ }, yaw: 0, depth: 0.45 } }),
    ));
    assert.equal(plan.ends?.kind, "seated");
    assert.ok(plan.end > 0);
    assert.equal(plan.interrupts, sitInterrupts);
    assert.equal(plan.yields, UPPER_BODY_YIELDS);
  });

  test("refuses a seat placed out of reach behind the standing feet", () => {
    assert.equal(readMotionFinding(everydaySit(
      motionActionContext(body, { seat: { at: { x: 0, y: seatHeight, z: seatZ - 4 }, yaw: 0, depth: 0.45 } }),
    )).domain, "motion");
  });
});