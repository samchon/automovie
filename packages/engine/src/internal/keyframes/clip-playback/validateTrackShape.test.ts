import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieTrack } from "@automovie/interface";

import { validateTrackShape } from "./validateTrackShape";

describe("validateTrackShape", () => {
  const track = (times: number[]): IAutoMovieTrack => ({
    channel: { kind: "node", node: "hip", path: "translation" },
    interpolation: "linear",
    times,
    values: times.flatMap((time) => [time, 0, 0]),
  });

  test("accepts a readable track and throws its first fault under the channel key", () => {
    validateTrackShape(track([0, 1, 2]), "node:hip:translation", 2);
    assert.throws(() => validateTrackShape(track([0, 2, 1]), "k", 4), {
      message: 'track "k" keyframe times must be strictly increasing; 1 is not greater than 2',
    });
    assert.throws(() => validateTrackShape(track([]), "k", 4), {
      message: 'track "k" must have keyframes to sample',
    });
  });
});
