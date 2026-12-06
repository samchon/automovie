import type {
  IAutoMovieClipShapeFault,
  IAutoMovieClipTrackShapeFaults,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { clipTrackShapeFaults } from "./clipTrackShapeFaults";

const SCALAR: IAutoMovieClipTrackShapeFaults.ITrack = {
  channel: { kind: "pointer", pointer: "/lights/key/intensity", valueType: "scalar" },
  interpolation: "linear",
  times: [0, 2],
  values: [0, 1],
};

function locations(faults: readonly IAutoMovieClipShapeFault[]): unknown[] {
  return faults.map(({ kind, field, value }) => [kind, field, value]);
}

describe("clipTrackShapeFaults", (): void => {
  test("accepts both clock boundaries", (): void => {
    assert.deepEqual(clipTrackShapeFaults(SCALAR, 2), []);
  });

  test("reports clock bounds, then ordering, then value width, each at its address", (): void => {
    assert.deepEqual(
      locations(
        clipTrackShapeFaults(
          { ...SCALAR, times: [-1, 3, 2, 2], values: [0, 0, 0, 0, 1, 1, 1, 1] },
          2,
        ),
      ),
      [
        ["temporal", "times[0]", -1],
        ["temporal", "times[1]", 3],
        ["temporal", "times[2]", 2],
        ["temporal", "times[3]", 2],
        ["type", "values", 8],
      ],
    );
  });

  test("reports each empty input without dividing by it", (): void => {
    assert.deepEqual(locations(clipTrackShapeFaults({ ...SCALAR, times: [], values: [] }, 2)), [
      ["type", "times", []],
      ["type", "values", []],
    ]);
  });

  test("a nonpositive clip duration applies no upper bound", (): void => {
    assert.deepEqual(locations(clipTrackShapeFaults({ ...SCALAR, times: [-1, 2] }, 0)), [
      ["temporal", "times[0]", -1],
    ]);
  });

  test("a fractional stride states the channel's own per-keyframe need", (): void => {
    assert.deepEqual(
      clipTrackShapeFaults({ ...SCALAR, values: [0, 1, 2] }, 2).map(({ message }) => message),
      [
        "values length must divide evenly by keyframe count 2, but 3 does not; this channel carries 1 per keyframe, so values must hold 2",
      ],
    );
  });

  test("a cubic spline stores three values per keyframe width", (): void => {
    const cubic = { ...SCALAR, interpolation: "cubicspline" as const };
    assert.deepEqual(clipTrackShapeFaults({ ...cubic, values: [0, 0, 0, 1, 1, 1] }, 2), []);
    assert.deepEqual(
      clipTrackShapeFaults({ ...cubic, values: [0, 0, 1, 1] }, 2).map(({ message }) => message),
      ["cubicspline stride must be divisible by 3, but 4 values / 2 times gives 2"],
    );
    assert.deepEqual(
      clipTrackShapeFaults({ ...cubic, values: Array(12).fill(0) }, 2).map(({ message }) => message),
      ["value width must be 1, but was 2; 12 values / 2 times must be 6"],
    );
  });

  test("a morph-weights track states no width of its own", (): void => {
    assert.deepEqual(
      clipTrackShapeFaults(
        { ...SCALAR, channel: { kind: "node", node: "face", path: "weights" }, values: [0, 1, 2, 3, 4, 5] },
        2,
      ),
      [],
    );
  });
});
