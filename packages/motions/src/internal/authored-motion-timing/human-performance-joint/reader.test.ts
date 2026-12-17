import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionJointTiming,
} from "@automovie/interface";
import { beforeAll, test } from "vitest";

import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanPerformance,
} from "../../../index";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { indexHumanPerformanceView } from "../../test/motions/indexHumanPerformanceView";
import { settleHumanContext } from "../../human-performance-aim/prepare-human-context/settleHumanContext";
import { standingPerformanceState } from "../../test/motions/standingPerformanceState";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { reader } from "./reader";
import { requireMotionValue } from "../../test/motions/requireMotionValue";

/** The timing `alpha` agreed for a handshake: reach 0–1 s, shake 1–2 s. */
const AGREED: IAutoMovieMotionJointTiming = {
  phases: [
    { name: "reach", start: 0, end: 1 },
    { name: "shake", start: 1, end: 2 },
  ],
  starts: { alpha: 0, beta: 0 },
};

let self: IHumanPerformanceState;
beforeAll(async (): Promise<void> => {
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
  const timing: IAutoMovieMotionJointTiming = requireMotionValue(reader(self, "beta", 0.5, () => assert.fail("an agreed role must not be measured again"))("handshake", "receiver", { role: "giver", subject: "alpha" }, [
    { name: "reach", least: 0.4 },
  ]));
  assert.equal(timing, AGREED);
  assert.equal(self.timings.length, 1);
});

test("refuses a need the partner's agreed phase cannot give from the role's set-out", () => {
  const result: ReturnType<ReturnType<typeof reader>> =
    reader(self, "beta", 0.5, () => assert.fail("an agreed role must not be measured again"))("handshake", "receiver", { role: "giver", subject: "alpha" }, [
      { name: "shake", least: 0.5 },
      { name: "reach", least: 0.6 },
    ]);
  assert.ok(!result.success);
  assert.equal(result.value, null);
  const error: (typeof result.errors)[number] = result.errors[0]!;
  assert.equal(error.kind, "participant");
  assert.equal(error.axis, "roles");
  assert.equal(error.value, "beta");
  assert.match(error.reason, /phase "reach"/);
  assert.deepEqual(error.feasible, { kind: "range", minimum: 0, maximum: 0.5, unit: "s" });
  assert.equal(error.location?.filmTime, 0.5);
  assert.equal(self.timings.length, 1);
});

test("a shared hold waits for the slower role in either planning order", async () => {
  const body = await humanFixtureBody("m-average");
  let reads: number = 0;
  function part(subject: string, other: string, hold: number, expected: string = "stand") {
    return {
      chain: AutoMovieMotionHumanChain.subject(subject),
      playing: {
        name: "stand",
        params: { hold },
        template: (context: IAutoMovieMotionHumanActionContext<{ hold: number }>) => {
          const timing = context.timing!(
            "pairedHold", subject, { role: other, subject: other },
            [{ name: "wait", least: context.params.hold }],
            {
              action: () => expected,
              needs: (partner, pending) => {
                ++reads;
                assert.equal(pending.subject, partner.subject);
                assert.ok("hold" in pending.params && typeof pending.params.hold === "number");
                return {
                  success: true,
                  value: [{ name: "wait", least: pending.params.hold }],
                };
              },
            },
          );
          if (!timing.success) return timing;
          return AutoMovieMotionHumanEveryday.stand({
            ...context,
            params: { hold: timing.value.phases[0]!.end - context.offset },
          });
        },
      },
    } as const;
  }
  const a = part("a", "b", 0.49);
  const b = part("b", "a", 0.57);
  function play(parts: readonly [typeof a, typeof b]) {
    return AutoMovieMotionHumanPerformance.prepare({
      seed: "pairedHold",
      performers: ["a", "b"].map((subject, x) => ({
        subject, body, at: { x, y: 0, z: 0 }, yaw: 0,
        proficiency: { type: "level", level: "trained" },
      })),
      composition: AutoMovieMotionHumanChain.together(parts).node,
    });
  }
  for (const parts of [[a, b], [b, a]] as const) {
    const film = requireMotionValue(play(parts));
    const prepared: number = reads;
    for (const subject of ["a", "b"]) {
      assert.ok(nclose(film.segments(subject)[0]!.end, 0.57, 1e-12));
      const pose = film.pose(subject);
      for (const t of [0.57, 0, 0.49, 0.57]) pose(t);
    }
    assert.equal(reads, prepared, "playback never measures a pending role");
  }
  reads = 0;
  const wrong = play([part("a", "b", 0.49, "receive"), part("b", "a", 0.57, "handOver")]);
  assert.ok(!wrong.success);
  assert.ok(wrong.errors.some((error) =>
    error.kind === "participant" && error.axis === "roles" && error.reason.includes("stand"),
  ));
  assert.equal(reads, 0, "an unrelated intent cannot supply the partner's needs");
});

test("settlement refuses an increased need without changing an agreed phase", () => {
  const context = self.people[0]!.segments[0]!.context;
  const settled = settleHumanContext(self, {
    ...context, subject: "beta", offset: 0.5,
    timing: () => assert.fail("settlement must reuse the agreement"),
  });
  const result = settled.timing!(
    "handshake", "receiver", { role: "giver", subject: "alpha" },
    [{ name: "reach", least: 0.6 }],
  );
  assert.ok(!result.success);
  assert.equal(result.errors[0]!.axis, "roles");
  assert.equal(result.errors[0]!.location?.filmTime, 0.5);
  assert.equal(self.timings.length, 1);
  assert.equal(self.timings[0]!.agreed, AGREED);
});
