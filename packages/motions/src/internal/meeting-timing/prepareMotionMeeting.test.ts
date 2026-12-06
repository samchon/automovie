import type { IAutoMovieMotionHumanBody, IAutoMovieMotionMeetingKind, IAutoMovieMotionMeetingRole } from "@automovie/interface";

import { captureRefusal } from "../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareMotionMeeting } from "./prepareMotionMeeting";

/** A two-role kind whose timing a refused meeting never reads. */
const KIND: IAutoMovieMotionMeetingKind = {
  name: "toast",
  roles: ["host", "guest"],
  contacts: {},
  timing: (): never => {
    throw new Error("a refused meeting reads no timing");
  },
};

const role = (body: IAutoMovieMotionHumanBody, name: string, subject: string): IAutoMovieMotionMeetingRole => ({
  name,
  subject,
  body,
  posture: { root: { x: 0, y: 0.95, z: 0 }, yaw: 0 },
  bones: [],
});

describe("prepareMotionMeeting", () => {
  test("refuses no role and more roles than the kind has on roles, with the whole range", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const roles of [[], [role(body, "host", "a"), role(body, "guest", "b"), role(body, "guest", "c")]]) {
      const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () => prepareMotionMeeting(KIND)(roles, { start: 0 }));
      assert.equal(refusal?.kind, "participant");
      assert.equal(refusal?.axis, "roles");
      assert.deepEqual(refusal?.feasible, { kind: "range", minimum: 1, maximum: 2, unit: "", whole: true });
    }
  });

  test("refuses a role the kind does not name, listing its roles", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const roles = [role(body, "waiter", "a")];
    const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () => prepareMotionMeeting(KIND)(roles, { start: 0 }));
    assert.equal(refusal?.axis, "role");
    assert.deepEqual(refusal?.feasible, { kind: "alternatives", values: ["host", "guest"] });
  });
});
