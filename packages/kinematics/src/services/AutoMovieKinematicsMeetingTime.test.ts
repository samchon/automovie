import type { IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { AutoMovieKinematicsMeetingTime } from "./AutoMovieKinematicsMeetingTime";

describe("The first meeting with a moving target", (): void => {
  const goer: AutoMovieKinematicsMeetingTime.IGoer = {
    leaves: 0, at: { x: 0, y: 0, z: 0 }, start: 2, end: 2, speed: 2, acceleration: 1000, braking: 1000, detour: 1, wants: null,
  };
  const find = (from: number, speed: number, wants: AutoMovieKinematicsMeetingTime.IGoer["wants"] = null): IAutoMovieStagingResult<AutoMovieKinematicsMeetingTime.IMeeting> =>
    AutoMovieKinematicsMeetingTime.find({
      target: { kind: "place", width: 3, times: Float64Array.of(0, 20), coefficients: Float64Array.of(from, speed, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0) },
      goers: [{ ...goer, wants }], interval: { start: 0, end: 20 }, tolerance: 1e-4,
    });

  test("the distance and both speeds give the second", (): void => {
    for (const [from, speed, second] of [[4, 0, 2], [6, -1, 2], [3, 1, 3]] as const) {
      const meeting = acceptStaged(find(from, speed));
      assert.ok(Math.abs(meeting.second - second) < 1e-3);
      assert.ok(Math.abs(meeting.at.x - (from + speed * second)) < 1e-2);
    }
  });

  test("one that wants more time meets it later", (): void => {
    // It wants 2 seconds for each metre, and the target comes nearer by 1 metre a second.
    const meeting = acceptStaged(find(6, -1, { distance: 1, seconds: 2, power: 1 }));
    assert.ok(Math.abs(meeting.second - 4) < 1e-3);
  });

  test("a target that is faster is never reached, and the distance is told", (): void => {
    const [error] = refuseStaged(find(5, 3));
    assert.equal(error?.kind, "missed");
  });
});
