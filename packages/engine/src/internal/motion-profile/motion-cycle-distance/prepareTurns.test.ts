import type { IAutoMovieMotionCycle, IAutoMovieSpeedProfile } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepare } from "./prepare";
import { prepareTurns } from "./prepareTurns";

function profile(phases: IAutoMovieSpeedProfile.IPhase[], start: number, end: number): IAutoMovieSpeedProfile.IProfile {
  return {
    phases,
    stretches: [],
    start,
    end,
    length: 0,
    peak: 0,
    at: (): IAutoMovieSpeedProfile.IState => ({ distance: 0, speed: 0, acceleration: 0 }),
    when: (): number => 0,
  };
}

const strides: IAutoMovieMotionCycle.IStride[] = [{ speed: 1, length: 2 }];

describe("prepareTurns", () => {
  const turns = prepareTurns(
    prepare(
      profile(
        [
          { start: 1, end: 3, from: 0, to: 2, speed: 0, acceleration: 1, anchor: "start", stretch: 0 },
          { start: 3, end: 5, from: 2, to: 6, speed: 2, acceleration: 0, anchor: "start", stretch: 0 },
        ],
        1,
        5,
      ),
      strides,
    ),
  );

  test("reads no turns at or before the profile opens and all of them at or after it closes", () => {
    assert.equal(turns(0), 0);
    assert.equal(turns(1), 0);
    // On a constant 2 m stride the turns are distance / 2: (2 + 4) / 2.
    assert.equal(turns(5), 3);
    assert.equal(turns(8), 3);
  });

  test("reads distance over stride inside each phase", () => {
    // 1 s into the rise at 1 m/s^2 covers 0.5 m.
    assert.equal(turns(2), 0.25);
    // 1 s into the cruise adds 2 m to the rise's 2 m.
    assert.equal(turns(4), 2);
  });

  test("reads nothing for a profile without phases", () => {
    assert.equal(prepareTurns(prepare(profile([], 0, 1), strides))(0.5), 0);
  });
});
