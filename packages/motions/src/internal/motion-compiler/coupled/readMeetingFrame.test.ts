import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { ORIGIN } from "../../reference-frames/ORIGIN";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { readMeetingFrame } from "./readMeetingFrame";

test("an arm wrestler's elbow bears on its own pad, apart from the clasp and the rival's", async (): Promise<void> => {
  const entrance: IAutoMovieMotionHumanActionContext = motionActionContext(
    await humanFixtureBody("m-average"),
    {},
  );
  type SiteReader = ReturnType<NonNullable<IAutoMovieMotionHumanPropReader["prepareSite"]>>;
  const pads: Readonly<Record<string, IAutoMovieVector3>> = {
    near: { x: 0, y: 0.75, z: -0.15 },
    far: { x: 0, y: 0.75, z: 0.15 },
  };
  const table: IAutoMovieMotionHumanPropReader = {
    prop: { subject: "table", frame: ORIGIN, points: {} },
    frame: (): IAutoMovieRigidTransform => ORIGIN,
    prepareSite(id: string): SiteReader {
      return (): ReturnType<SiteReader> => ({
        success: true,
        value: { ...ORIGIN, position: pads[id]! },
      });
    },
  };
  const context: IAutoMovieMotionHumanActionContext = {
    ...entrance,
    prop: (): IAutoMovieMotionHumanPropReader => table,
  };
  const meeting: IAutoMovieMotionHumanMeeting.IShareArmWrestle = {
    kind: "armWrestle",
    roles: [
      { name: "first", subject: context.subject, side: "right" },
      { name: "second", subject: "rival", side: "right" },
    ],
    elbows: {
      first: { prop: "table", point: "near" },
      second: { prop: "table", point: "far" },
    },
    over: { x: 0, y: 0.75, z: 0 },
    surface: { prop: "table", point: "near" },
  };
  for (const [role, point] of [["first", "near"], ["second", "far"]] as const) {
    const read = readMeetingFrame(context, { type: "meeting", meeting, role, contact: "elbow" }, "target");
    if (!read.success) assert.fail(JSON.stringify(read.errors));
    const { x, y, z } = pads[point]!;
    assert.ok(
      nclose(read.value.position.x, x) && nclose(read.value.position.y, y) && nclose(read.value.position.z, z),
      `${role}: ${JSON.stringify(read.value.position)}`,
    );
  }
  // One point named for both elbows is refused, not planted twice.
  const shared: IAutoMovieMotionHumanMeeting.IShareArmWrestle = {
    ...meeting,
    elbows: { first: meeting.surface, second: meeting.surface },
  };
  const refused = readMeetingFrame(context, { type: "meeting", meeting: shared, role: "first", contact: "elbow" }, "target");
  assert.ok(!refused.success);
  assert.equal(refused.errors[0]!.axis, "target.meeting.elbows");
});
