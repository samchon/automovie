import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPlacedAction } from "@automovie/interface";

import { captureRefusal } from "../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { preparedMotion } from "../../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { readMeetingBearingAnchor } from "./readMeetingBearingAnchor";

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
    const absent: AutoMovieMotionHumanRefusal | null = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      readMeetingBearingAnchor(context, undefined),
    );
    assert.equal(absent?.kind, "participant");
    assert.equal(absent?.axis, "anchor");
    const unknown: AutoMovieMotionHumanRefusal | null = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      readMeetingBearingAnchor(context, "nobody"),
    );
    assert.equal(unknown?.kind, "participant");
    assert.equal(unknown?.axis, "anchor");
    assert.equal(unknown?.value, "nobody");
  });
});
