import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IAutoMovieClip, IAutoMovieTrack } from "@automovie/interface";

import { authoredRotationCriticalTimes } from "./authoredRotationCriticalTimes";

const clip = (tracks: IAutoMovieTrack[]): IAutoMovieClip => ({
  id: "clip",
  name: null,
  duration: 2,
  loop: "none",
  tracks,
});
const rotation = (times: number[], values: number[], interpolation: IAutoMovieTrack["interpolation"]): IAutoMovieTrack => ({
  channel: { kind: "node", node: "hips", path: "rotation" },
  times,
  values,
  interpolation,
});

describe("authoredRotationCriticalTimes", () => {
  test("keeps each key and its nearest representable neighbours inside the shot", () => {
    const times = authoredRotationCriticalTimes(
      [clip([rotation([0, 1, 3], [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1], "step")])],
      2,
    );
    // 3 lies past the shot; 0 has no neighbour below it.
    assert.deepEqual(
      [...times].sort((a, b) => a - b),
      [0, Number.MIN_VALUE, 1 - 2 ** -53, 1, 1 + 2 ** -52],
    );
  });

  test("adds the interior extremum of a linear rotation's component", () => {
    // w = cos(-30 + 60 t degrees) peaks halfway between the keys.
    const s = Math.sin(Math.PI / 6);
    const c = Math.cos(Math.PI / 6);
    const times = [
      ...authoredRotationCriticalTimes([clip([rotation([0, 2], [-s, 0, 0, c, s, 0, 0, c], "linear")])], 2),
    ].sort((a, b) => a - b);
    assert.equal(times[0], 0);
    assert.equal(times.at(-1), 2);
    assert.equal(times.at(-2), 2 - 2 ** -52);
    const middle = times.filter((t) => t > 0.5 && t < 1.5);
    assert.equal(middle.length, 3);
    assert.ok(Math.abs(middle[1]! - 1) < 1e-9);
  });

  test("reads no extremum from a non-rotation channel", () => {
    const track: IAutoMovieTrack = {
      channel: { kind: "node", node: "hips", path: "translation" },
      times: [0, 2],
      values: [0, 0, 0, 1, 1, 1],
      interpolation: "linear",
    };
    assert.equal(authoredRotationCriticalTimes([clip([track])], 2).size, 4);
  });
});
