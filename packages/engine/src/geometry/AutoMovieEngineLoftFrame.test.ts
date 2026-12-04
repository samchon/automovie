import { AutoMovieEngineLoftFrame } from "@automovie/engine";
import type { IAutoMovieLoftSectionFrame } from "@automovie/interface";

import { assert, test } from "../../../../tooling/test-runner/src/support/unit";

test("AutoMovieEngineLoftFrame places a horizontal frame at the station with an upward normal", () => {
  const frame: IAutoMovieLoftSectionFrame = AutoMovieEngineLoftFrame.horizontal(5);
  assert.deepEqual(frame, {
    origin: [0, 5, 0],
    u: [1, 0, 0],
    v: [0, 0, 1],
  });
  assert.deepEqual(AutoMovieEngineLoftFrame.normal(frame), [0, 1, 0]);
});
