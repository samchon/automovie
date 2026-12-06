import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { refuseHumanMeetingKind } from "./refuseHumanMeetingKind";

describe("refuseHumanMeetingKind", () => {
  test("throws a reach refusal on the roles with the gap and its feasible range in metres", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const role = { name: "giver", subject: "ann", body, posture: { root: { x: 0, y: 0.9, z: 0 }, yaw: 0 }, bones: [] };
    assert.throws(
      () => refuseHumanMeetingKind("handshake", role, 1.4, 0.3, 0.9),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "reach" &&
        error.axis === "roles" &&
        error.value === 1.4 &&
        error.feasible?.kind === "range" &&
        error.feasible.minimum === 0.3 &&
        error.feasible.maximum === 0.9 &&
        error.reason.includes("ann") &&
        error.reason.includes("giver"),
    );
  });
});
