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

test("refuses an agreed length inside a gap the role states, but takes its ends", () => {
  const read = reader(self, "beta", 0.5, () => assert.fail("already agreed"));
  const partner = { role: "giver", subject: "alpha" };
  // The agreed reach leaves beta 0.5 s.
  for (const gap of [{ left: 0.25, right: 0.5 }, { left: 0.5, right: null }])
    assert.equal(
      requireMotionValue(read("handshake", "receiver", partner, [
        { name: "reach", least: 0.125, blocked: [gap] },
      ])),
      AGREED,
    );
  for (const gap of [{ left: 0.25, right: 0.75 }, { left: 0.25, right: null }]) {
    const result = read("handshake", "receiver", partner, [
      { name: "reach", least: 0.125, blocked: [gap] },
    ]);
    assert.ok(!result.success);
    assert.equal(result.errors[0]!.kind, "participant");
    assert.equal(result.errors[0]!.axis, "roles");
    assert.deepEqual(result.errors[0]!.feasible, { kind: "range", minimum: 0.125, maximum: 0.25, unit: "s" });
  }
});

test("an unknown phase and a negative duration report different repairs", () => {
  const read = reader(self, "beta", 0.5, () => assert.fail("already agreed"));
  const partner = { role: "giver", subject: "alpha" };
  const missing = read("handshake", "receiver", partner, [{ name: "leave", least: 0.1 }]);
  assert.ok(!missing.success);
  assert.equal(missing.errors[0]!.value, "leave");
  assert.deepEqual(missing.errors[0]!.feasible, { kind: "alternatives", values: ["reach", "shake"] });
  const negative = read("handshake", "receiver", partner, [{ name: "reach", least: -1 }]);
  assert.ok(!negative.success);
  assert.equal(negative.errors[0]!.value, -1);
  assert.deepEqual(negative.errors[0]!.feasible, { kind: "range", minimum: 0, maximum: null, unit: "s" });
  for (const names of [["shake", "reach"], ["reach", "reach"]]) {
    const invalid = read("handshake", "receiver", partner, names.map((name) => ({ name, least: 0.1 })));
    assert.ok(!invalid.success);
    assert.equal(invalid.errors[0]!.kind, "parameter");
    assert.deepEqual(invalid.errors[0]!.value, names);
  }
});

test("a shared hold waits for the slower role in either planning order", async () => {
  const body = await humanFixtureBody("m-average");
  let reads: number = 0;
  let staggered = false;
  function demand(role: string, duration: number) {
    const wait = { name: "wait", least: duration };
    if (!staggered) return [wait];
    return role === "a"
      ? [{ name: "offer", least: 0.125 }, wait]
      : [wait, { name: "withdraw", least: 0.25 }];
  }
  function part(subject: string, other: string, hold: number, expected: string = "stand") {
    return {
      chain: AutoMovieMotionHumanChain.subject(subject),
      playing: {
        name: "stand",
        params: { hold },
        template: (context: IAutoMovieMotionHumanActionContext<{ hold: number }>) => {
          const timing = context.timing!(
            "pairedHold", subject, { role: other, subject: other },
            demand(subject, context.params.hold),
            {
              action: () => expected,
              needs: (partner, pending) => {
                ++reads;
                assert.equal(pending.subject, partner.subject);
                assert.ok("hold" in pending.params && typeof pending.params.hold === "number");
                return {
                  success: true,
                  value: demand(partner.subject, pending.params.hold),
                };
              },
            },
          );
          if (!timing.success) return timing;
          if (staggered)
            assert.deepEqual(timing.value.phases, [
              { name: "offer", start: 0, end: 0.125 },
              { name: "wait", start: 0.125, end: 0.125 + 0.57 },
              { name: "withdraw", start: 0.125 + 0.57, end: 0.125 + 0.57 + 0.25 },
            ]);
          return AutoMovieMotionHumanEveryday.stand({
            ...context,
            params: { hold: timing.value.phases.at(-1)!.end - context.offset },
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
  staggered = true;
  for (const parts of [[a, b], [b, a]] as const) {
    const film = requireMotionValue(play(parts));
    for (const subject of ["a", "b"])
      assert.ok(nclose(film.segments(subject)[0]!.end, 0.945, 1e-12));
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

test("two helpers measure the same supported entry once, whichever helper plans first", async () => {
  const body = await humanFixtureBody("m-average");
  const cast = ["left", "right", "supported"];
  let groups = 0;
  let duplicate = false;
  let understated = false;
  function part(subject: string) {
    return {
      chain: AutoMovieMotionHumanChain.subject(subject),
      playing: {
        name: "stand",
        params: { hold: subject === "supported" ? 0.5 : 0.4 },
        template: (context: IAutoMovieMotionHumanActionContext<{ hold: number }>) => {
          const timing = context.timing!(
            "sharedSupport", subject,
            cast.filter((id) => id !== subject).map((id) => ({ role: id, subject: id })),
            [{ name: "wait", least: context.params.hold }],
            {
              action: () => "stand",
              group: (entries) => {
                ++groups;
                assert.deepEqual(entries.map((entry) => entry.context.subject), cast);
                const supported = entries[2]!.context.params;
                assert.ok("hold" in supported && typeof supported.hold === "number");
                const start = supported.hold;
                return {
                  success: true,
                  value: entries.map(({ partner }) => ({
                    subject: duplicate ? "left" : partner.subject,
                    needs: [{ name: "wait", least: understated ? 0.3 : start + (partner.role === "right" ? 0.2 : 0) }],
                  })).reverse(),
                };
              },
            },
          );
          if (!timing.success) return timing;
          return AutoMovieMotionHumanEveryday.stand({
            ...context, params: { hold: timing.value.phases[0]!.end - context.offset },
          });
        },
      },
    } as const;
  }
  function play(first: string, second: string) {
    return AutoMovieMotionHumanPerformance.prepare({
      seed: "sharedSupport",
      performers: cast.map((subject, x) => ({
        subject, body, at: { x, y: 0, z: 0 }, yaw: 0,
        proficiency: { type: "level", level: "trained" },
      })),
      composition: AutoMovieMotionHumanChain.together([part(first), part(second), part("supported")]).node,
    });
  }
  for (const [first, second] of [["left", "right"], ["right", "left"]] as const) {
    groups = 0;
    const film = requireMotionValue(play(first, second));
    for (const subject of cast) assert.ok(nclose(film.segments(subject)[0]!.end, 0.7, 1e-12));
    assert.equal(groups, 1);
  }
  duplicate = true;
  const failed = play("left", "right");
  assert.ok(!failed.success);
  assert.ok(failed.errors.some((error) => error.axis === "roles" && error.reason.includes("exactly once")));
  duplicate = false;
  understated = true;
  const short = play("left", "right");
  assert.ok(!short.success);
  assert.ok(short.errors.some((error) => error.axis === "roles" && error.value === "left"));
});
