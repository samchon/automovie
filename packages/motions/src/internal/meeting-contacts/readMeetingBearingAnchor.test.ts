import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPlacedAction } from "@automovie/interface";

import { captureRefusal } from "../test/motions/captureRefusal";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { preparedMotion } from "../test/motions/preparedMotion";

import { readMeetingBearingAnchor } from "./readMeetingBearingAnchor";
import { isHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

describe("readMeetingBearingAnchor", () => {
  test("returns the partner's earlier placed action under its anchor", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const placed: IAutoMovieMotionHumanPlacedAction = {
      subject: "b",
      name: "stand",
      family: "stand",
      params: {},
      motion: preparedMotion.of([]),
      offset: 0,
      entryTime: 0,
      end: 1,
    };
    const context = motionActionContext(body, {}, { actions: { lead: placed } });
    assert.equal(readMeetingBearingAnchor(context, "lead"), placed);
  });

  test("refuses a missing anchor and an anchor with no placed action as participant faults", async () => {
    const context = motionActionContext(await humanFixtureBody("m-average"), {});
    const absent: HumanMotionAbort | null = captureRefusal(isHumanMotionAbort, () =>
      readMeetingBearingAnchor(context, undefined),
    );
    assert.equal(absent?.kind, "participant");
    assert.equal(absent?.axis, "anchor");
    const unknown: HumanMotionAbort | null = captureRefusal(isHumanMotionAbort, () =>
      readMeetingBearingAnchor(context, "nobody"),
    );
    assert.equal(unknown?.kind, "participant");
    assert.equal(unknown?.axis, "anchor");
    assert.equal(unknown?.value, "nobody");
  });
});
