import type {
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanManoeuvre,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { travelSpeeds } from "./travelSpeeds";

/** Members whose legs are the given hip heights; nothing else is read. */
function members(...hips: number[]): IAutoMovieMotionHumanEnsemble.IMember[] {
  return hips.map(
    (hipHeight: number) =>
      ({ body: { measure: { hipHeight } } }) as unknown as IAutoMovieMotionHumanEnsemble.IMember,
  );
}

function gait(name: IAutoMovieMotionHumanManoeuvre["gait"]): IAutoMovieMotionHumanManoeuvre {
  return { gait: name } as IAutoMovieMotionHumanManoeuvre;
}

describe("travelSpeeds", () => {
  test("walks and runs at a Froude speed, so four times the leg goes twice as fast", () => {
    for (const name of ["walk", "run"] as const) {
      const [short, long] = travelSpeeds(members(0.5, 2), gait(name));
      assert.ok(Math.abs(long! / short! - 2) <= 1e-12, name);
    }
  });

  test("runs faster than it walks on the same leg", () => {
    const [walk] = travelSpeeds(members(0.9), gait("walk"));
    const [run] = travelSpeeds(members(0.9), gait("run"));
    assert.ok(run! > walk!);
  });

  test("drills at the regulation's step times its cadence, whatever the leg", () => {
    // Quick time: 30-inch steps, 120 a minute; double time: 180 a minute.
    assert.deepEqual(
      travelSpeeds(members(0.8, 1), gait("march")).map((v: number) => Math.round(v * 1e9) / 1e9),
      [1.524, 1.524],
    );
    assert.deepEqual(
      travelSpeeds(members(0.8), gait("double")).map((v: number) => Math.round(v * 1e9) / 1e9),
      [2.286],
    );
  });
});
