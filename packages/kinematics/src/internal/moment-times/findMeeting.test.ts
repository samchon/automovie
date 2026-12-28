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
});
