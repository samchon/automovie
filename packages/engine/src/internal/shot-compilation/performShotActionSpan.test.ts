import type { IAutoMovieActionCall } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { performShotActionSpan } from "./performShotActionSpan";

describe("performShotActionSpan", (): void => {
  const span = (start: number, duration: number | "auto"): [number, number] =>
    performShotActionSpan({ start, duration } as unknown as IAutoMovieActionCall, 4);

  test("an auto duration runs to the shot's end", (): void => {
    assert.deepEqual(span(1, "auto"), [1, 4]);
  });

  test("a timed duration ends at start plus duration, clipped to the shot", (): void => {
    assert.deepEqual(span(1, 2), [1, 3]);
    assert.deepEqual(span(3, 2), [3, 4]);
  });
});
