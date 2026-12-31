import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsMeetingTime } from "../../services/AutoMovieKinematicsMeetingTime";
import { acceptStaged } from "../test/acceptStaged";
import { refuseStaged } from "../test/refuseStaged";

const plain = (
  own: Partial<AutoMovieKinematicsMeetingTime.IGoer>,
): AutoMovieKinematicsMeetingTime.IGoer => ({
  leaves: 0,
  at: { x: 0, y: 0, z: 0 },
  start: 0,
  speed: null,
  acceleration: null,
  braking: null,
  detour: 1,
  wants: null,
  ...own,
});

describe("findMeeting crossing certification and standing breakpoints", (): void => {
  test("verifies and refines an interpolated moving-target crossing instead of accepting an unreached point", (): void => {
    // Target stays at x = 1 until t = 0.45, then drops linearly to x = 0 at t = 0.50:
    // x(t) = 1 for t <= 0.45, else 20 * (0.5 - t).
    // Mover has speed 1 from origin: exact meeting is 20*(0.5 - t) = t => t = 10/21 ~= 0.476190476.
    // Raw linear interpolation over [0.25, 0.50] lands at 0.40 where x(0.40) = 1 > 0.40 (unreached!).
    const xAt = (t: number): number => (t <= 0.45 ? 1 : Math.max(0, 20 * (0.5 - t)));
    const found = acceptStaged(
      AutoMovieKinematicsMeetingTime.find({
        target: (second) => ({
          success: true,
          value: { at: { x: xAt(second), y: 0, z: 0 }, recedes: 0 },
        }),
        goers: [plain({ speed: 1 })],
        interval: { start: 0, end: 1 },
        step: 0.25,
        tolerance: 1e-4,
      }),
    );
    const expected = 10 / 21;
    // Certified crossing: actual gap at returned second must not exceed cover.
    assert.ok(
      found.at.x <= found.second + 1e-9,
      `unreached interpolated crossing: at t=${found.second}, gap=${found.at.x} > cover=${found.second}`,
    );
    assert.ok(
      Math.abs(found.second - expected) < 1e-4,
      `expected crossing near ${expected}, got ${found.second}`,
    );
  });

  test("finds a crossing that opens and closes between two steps by halving what the enclosure leaves", (): void => {
    // The target comes to the mover from 0.3 s to 0.4 s and stays 2 m off else. Steps of 1 s miss that.
    const xAt = (t: number): number => (t > 0.3 && t < 0.4 ? 0 : 2);
    let reads = 0;
    const props: AutoMovieKinematicsMeetingTime.IProps = {
      target: (second) => {
        ++reads;
        return { success: true, value: { at: { x: xAt(second), y: 0, z: 0 }, recedes: 0 } };
      },
      goers: [plain({ speed: 1 })],
      interval: { start: 0, end: 1 },
      step: 1,
      tolerance: 1e-4,
    };
    assert.equal(AutoMovieKinematicsMeetingTime.find(props).success, false);
    reads = 0;
    const found = acceptStaged(
      AutoMovieKinematicsMeetingTime.find({
        ...props,
        enclose: (from, to) => (to > 0.3 && from < 0.4 ? 0 : 2),
      }),
    );
    assert.ok(found.second > 0.3 && found.second - 0.3 < 1e-4, `${found.second}`);
    assert.equal(found.at.x, 0);
    // Each halving reads one middle, so the reads grow with the depth and not with the time tolerance.
    assert.ok(reads < 80, `${reads}`);
  });

  test("adds zero refinement reads on a linear crossing that already satisfies the gap at the interpolated second", (): void => {
    let reads = 0;
    const found = acceptStaged(
      AutoMovieKinematicsMeetingTime.find({
        target: (second) => {
          ++reads;
          return { success: true, value: { at: { x: 0.9 - second, y: 0, z: 0 }, recedes: 0 } };
        },
        goers: [plain({ speed: 1 })],
        interval: { start: 0, end: 1 },
        step: 0.25,
        tolerance: 1e-4,
      }),
    );
    assert.ok(Math.abs(found.second - 0.45) < 1e-12);
    // Reads: t=0, t=0.25, t=0.50, plus 1 verification read at interpolated t=0.45 = 4 reads total.
    assert.equal(reads, 4);
  });

  test("standing multi-goer readiness breakpoint certifies an early meeting before a later unready mover", (): void => {
    // Goer A covers 0.25 by t=0.25; Goer B leaves at 0.5 with start=1, braking=1 (cannot brake at t=1).
    let reads = 0;
    const found = acceptStaged(
      AutoMovieKinematicsMeetingTime.find({
        standing: true,
        target: () => {
          ++reads;
          return { success: true, value: { at: { x: 0.25, y: 0, z: 0 }, recedes: 0 } };
        },
        goers: [
          plain({ leaves: 0, speed: 1 }),
          plain({ leaves: 0.5, start: 1, speed: 1, acceleration: 1, braking: 1 }),
        ],
        interval: { start: 0, end: 1 },
        step: 1 / 30,
        tolerance: 1e-4,
      }),
    );
    assert.ok(Math.abs(found.second - 0.25) < 1e-12);
    assert.ok(reads <= 2, `expected O(1) standing reads, got ${reads}`);

    // Positive control: gap = 2 is unreachable over [0, 1] -> certified missed.
    const [err] = refuseStaged(
      AutoMovieKinematicsMeetingTime.find({
        standing: true,
        target: () => ({ success: true, value: { at: { x: 2, y: 0, z: 0 }, recedes: 0 } }),
        goers: [plain({ leaves: 0, speed: 1 })],
        interval: { start: 0, end: 1 },
        step: 1 / 30,
        tolerance: 1e-4,
      }),
    );
    assert.equal(err?.kind, "missed");
  });

  test("distinguishes certified moving-target misses from undecided exhaustion while preserving nearest fallback", (): void => {
    const step = 1 / 30;
    // Narrow feasible window (0.4h, 0.6h) on an opaque moving target:
    // with certify=true and no cuts, exhaustion reports undecided and keeps nearest fallback.
    const narrow = (at: number): number => (at > 0.4 * step && at < 0.6 * step ? 0 : 2);
    const uncertified = AutoMovieKinematicsMeetingTime.find({
      target: (second) => ({ success: true, value: { at: { x: narrow(second), y: 0, z: 0 }, recedes: 0 } }),
      goers: [plain({ speed: 1 })],
      interval: { start: 0, end: step },
      step,
      tolerance: 1e-6,
      certify: true,
    });
    assert.equal(uncertified.success, false);
    assert.ok(uncertified.value !== null, "undecided exhaustion must preserve nearest fallback");
    assert.equal(uncertified.errors[0]?.kind, "undecided");

    // Supplying the cut at 0.5h finds the certified meeting.
    const withCut = acceptStaged(
      AutoMovieKinematicsMeetingTime.find({
        target: (second) => ({ success: true, value: { at: { x: narrow(second), y: 0, z: 0 }, recedes: 0 } }),
        goers: [plain({ speed: 1 })],
        interval: { start: 0, end: step },
        step,
        tolerance: 1e-6,
        cuts: [0.5 * step],
        certify: true,
      }),
    );
    assert.ok(withCut.second > 0.4 * step && withCut.second <= 0.5 * step);

    // Certified moving-target exclusion via `enclose` across N and 2N durations:
    // proves O(1) target reads independent of duration T, returns certified `missed` and keeps fallback.
    for (const duration of [4, 8]) {
      let reads = 0;
      const certified = AutoMovieKinematicsMeetingTime.find({
        target: (second) => {
          ++reads;
          return { success: true, value: { at: { x: 1, y: second, z: 0 }, recedes: 0 } };
        },
        enclose: () => 1,
        goers: [plain({ speed: 0.1 })],
        interval: { start: 0, end: duration },
        step,
        tolerance: 1e-4,
        certify: true,
      });
      assert.equal(certified.success, false);
      assert.ok(certified.value !== null && certified.value.second === 0);
      assert.equal(certified.errors[0]?.kind, "missed");
      assert.ok(reads <= 3, `expected O(1) <= 3 reads for certified miss over ${duration}s, got ${reads}`);
    }

    // Positive control: when `enclose` cannot rule out a crossing (0.2 <= maxCover=0.4),
    // findMeeting steps through the interval and reports undecided with nearest fallback.
    let steppedReads = 0;
    const unexcluded = AutoMovieKinematicsMeetingTime.find({
      target: (second) => {
        ++steppedReads;
        return { success: true, value: { at: { x: 1, y: second, z: 0 }, recedes: 0 } };
      },
      enclose: () => 0.2,
      goers: [plain({ speed: 0.1 })],
      interval: { start: 0, end: 4 },
      step: 0.5,
      tolerance: 1e-4,
      certify: true,
    });
    assert.equal(unexcluded.success, false);
    assert.ok(unexcluded.value !== null);
    assert.equal(unexcluded.errors[0]?.kind, "undecided");
    assert.ok(steppedReads >= 8, `expected stepping when enclosure does not exclude span, got ${steppedReads}`);
  });
});
