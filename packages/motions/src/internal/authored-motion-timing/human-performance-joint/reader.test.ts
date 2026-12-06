import type { IAutoMovieMotionJointTiming } from "@automovie/interface";
import assert from "node:assert/strict";
import { before, test } from "node:test";

import { indexHumanPerformanceView } from "../../../../../../tooling/test-runner/src/support/motions/indexHumanPerformanceView";
import { standingPerformanceState } from "../../../../../../tooling/test-runner/src/support/motions/standingPerformanceState";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { reader } from "./reader";

/** The timing `alpha` agreed for a handshake: reach 0–1 s, shake 1–2 s. */
const AGREED: IAutoMovieMotionJointTiming = {
  phases: [
    { name: "reach", start: 0, end: 1 },
    { name: "shake", start: 1, end: 2 },
  ],
  starts: { alpha: 0, beta: 0 },
};

let self: IHumanPerformanceState;
before(async (): Promise<void> => {
  const { state } = await standingPerformanceState();
  self = indexHumanPerformanceView({
    ...state,
    timings: [
      {
        act: "handshake",
        roles: [
          { subject: "alpha", needs: undefined },
          { subject: "beta", needs: undefined },
        ],
        agreed: AGREED,
        by: "alpha",
      },
    ],
  });
});

test("takes the timing a partner agreed while it lies ahead and states nothing", () => {
  // beta sets out at 0.5 s: reach gives it 1 − 0.5 = 0.5 s, enough for 0.4 s.
  const timing = reader(self, "beta", 0.5)("handshake", "receiver", { role: "giver", subject: "alpha" }, [
    { name: "reach", least: 0.4 },
  ]);
  assert.equal(timing, AGREED);
  assert.equal(self.timings.length, 1);
});

test("refuses a need the partner's agreed phase cannot give from the role's set-out", () => {
  assert.throws(
    () =>
      reader(self, "beta", 0.5)("handshake", "receiver", { role: "giver", subject: "alpha" }, [
        { name: "shake", least: 0.5 },
        { name: "reach", least: 0.6 },
      ]),
    (error: unknown): boolean => {
      assert.ok(error instanceof AutoMovieMotionHumanRefusal);
      assert.equal(error.kind, "participant");
      assert.equal(error.axis, "roles");
      assert.equal(error.value, "beta");
      assert.match(error.reason, /phase "reach"/);
      assert.deepEqual(error.feasible, { kind: "range", minimum: 0, maximum: 0.5, unit: "s" });
      return true;
    },
  );
  assert.equal(self.timings.length, 1);
});
