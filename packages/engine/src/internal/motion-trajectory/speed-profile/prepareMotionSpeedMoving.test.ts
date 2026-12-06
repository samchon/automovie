import type { IAutoMovieSpeedProfile } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMotionSpeedMoving } from "./prepareMotionSpeedMoving";

const phase = (anchor: IAutoMovieSpeedProfile.IPhase["anchor"], speed: number): IAutoMovieSpeedProfile.IPhase => ({
  start: 1,
  end: 3,
  from: 10,
  to: 18,
  speed,
  acceleration: 2,
  anchor,
  stretch: 0,
});

describe("prepareMotionSpeedMoving", (): void => {
  test("advances x0 + v0 t + a t^2 / 2 from a start-anchored phase", (): void => {
    const moving = prepareMotionSpeedMoving(phase("start", 2));
    assert.deepEqual(moving(1), { distance: 10, speed: 2 });
    assert.deepEqual(moving(2), { distance: 13, speed: 4 });
    assert.deepEqual(moving(3), { distance: 18, speed: 6 });
  });

  test("meets the end distance and speed of an end-anchored phase", (): void => {
    // Ending at 18 m and 6 m/s under 2 m/s^2 retraces the start-anchored phase above.
    const moving = prepareMotionSpeedMoving(phase("end", 6));
    assert.deepEqual(moving(3), { distance: 18, speed: 6 });
    assert.deepEqual(moving(2), { distance: 13, speed: 4 });
    assert.deepEqual(moving(1), { distance: 10, speed: 2 });
  });
});
