import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";

import { readMeetingBearingAnchor } from "./readMeetingBearingAnchor";

describe("readMeetingBearingAnchor", () => {
  test("refuses a missing anchor and an anchor with no placed action as participant faults", async () => {
    const context = motionActionContext(await humanFixtureBody("m-average"), {});
    const absent: ReturnType<typeof readMeetingBearingAnchor> = readMeetingBearingAnchor(context, undefined);
    assert.equal(absent.success, false);
    assert.equal(absent.value, null);
    assert.equal(absent.errors[0]?.kind, "participant");
    assert.equal(absent.errors[0]?.axis, "anchor");
    const unknown: ReturnType<typeof readMeetingBearingAnchor> = readMeetingBearingAnchor(context, "nobody");
    assert.equal(unknown.success, false);
    assert.equal(unknown.value, null);
    assert.equal(unknown.errors[0]?.kind, "participant");
    assert.equal(unknown.errors[0]?.axis, "anchor");
    assert.equal(unknown.errors[0]?.value, "nobody");
  });
});
