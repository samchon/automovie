import type { IAutoMovieTrack } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { stepsAt } from "./stepsAt";

function track(interpolation: IAutoMovieTrack["interpolation"]): IAutoMovieTrack {
  return {
    channel: { kind: "node", node: "cup", path: "translation" },
    times: [0, 1, 2],
    values: [0, 0, 0, 1, 0, 0, 2, 0, 0],
    interpolation,
  };
}

describe("stepsAt", (): void => {
  test("a STEP track changes at every key after its first, its last included", (): void => {
    const step: IAutoMovieTrack = track("step");
    assert.deepEqual(
      [0, 0.5, 1, 1.5, 2].map((time: number): boolean => stepsAt(step, time)),
      [false, false, true, false, true],
    );
  });

  test("an interpolated track never steps", (): void => {
    const linear: IAutoMovieTrack = track("linear");
    assert.deepEqual(
      [1, 2].map((time: number): boolean => stepsAt(linear, time)),
      [false, false],
    );
  });
});
