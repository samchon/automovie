import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionMeetingKind, IAutoMovieMotionMeetingRole } from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";

import { motionMeetingMet } from "./motionMeetingMet";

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

describe("motionMeetingMet", () => {
  test("refuses no role and more roles than the kind has on roles, with the whole range", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const roles of [[], [role(body, "host", "a"), role(body, "guest", "b"), role(body, "guest", "c")]]) {
      const outcome: ReturnType<typeof motionMeetingMet> = motionMeetingMet(KIND, roles, { start: 0 });
      assert.ok(!outcome.success);
      assert.equal(outcome.value, null);
      const refusal = outcome.errors[0];
      assert.equal(refusal?.kind, "participant");
      assert.equal(refusal?.axis, "roles");
      assert.deepEqual(refusal?.feasible, { kind: "range", minimum: 1, maximum: 2, unit: "", whole: true });
    }
  });

  test("refuses a role the kind does not name, listing its roles", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const roles = [role(body, "waiter", "a")];
    const outcome: ReturnType<typeof motionMeetingMet> = motionMeetingMet(KIND, roles, { start: 0 });
    assert.ok(!outcome.success);
    assert.equal(outcome.value, null);
    const refusal = outcome.errors[0];
    assert.equal(refusal?.axis, "role");
    assert.deepEqual(refusal?.feasible, { kind: "alternatives", values: ["host", "guest"] });
  });

  test("keeps the agreed clock when the tabletop has no admitted contact", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const kind: IAutoMovieMotionMeetingKind = {
      ...KIND,
      timing: () => ({ ready: 0.1, stroke: 0.5, relax: 1 }),
      tabletop: () => refuseHumanMotion({
        kind: "reach",
        axis: "tabletop",
        value: "pad",
        reason: "The elbow cannot reach the pad.",
        fix: "Move the pad within reach.",
      }, 2.5),
    };
    const outcome: ReturnType<typeof motionMeetingMet> = motionMeetingMet(
      kind,
      [role(body, "host", "a"), role(body, "guest", "b")],
      { start: 2 },
    );
    assert.ok(!outcome.success && outcome.value !== null);
    assert.equal(outcome.value.instants.stroke, 2.5);
    assert.equal(outcome.value.tabletop, undefined);
    assert.equal(outcome.value.solid, false);
    assert.equal(outcome.errors[0]?.axis, "tabletop");
  });
});
