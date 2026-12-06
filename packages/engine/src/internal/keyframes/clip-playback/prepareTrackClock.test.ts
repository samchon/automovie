import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareTrackClock } from "./prepareTrackClock";

describe("prepareTrackClock", () => {
  test("owns its times, prepares spans and starts an exact key's earlier segment", () => {
    const times = [0, 1, 2.5];
    const clock = prepareTrackClock(times);
    times[1] = 9;
    assert.deepEqual(clock.times, [0, 1, 2.5]);
    assert.deepEqual([...clock.spans], [1, 1.5]);
    assert.deepEqual(
      [-1, 0, 0.5, 1, 2, 2.5, 4].map(clock.segmentAt),
      [0, 0, 0, 0, 1, 1, 1],
    );
  });
});
