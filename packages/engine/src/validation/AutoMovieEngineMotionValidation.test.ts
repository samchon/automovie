import type {
  IAutoMovieClipShapeFault,
  IAutoMovieClipTrackShapeFaults,
} from "@automovie/interface";

import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieEngineMotionValidation } from "../index";

test("reports clock faults ahead of stride faults with their addresses", (): void => {
  const track: IAutoMovieClipTrackShapeFaults.ITrack = {
    channel: {
      kind: "pointer",
      pointer: "/lights/key/intensity",
      valueType: "scalar",
    },
    interpolation: "linear",
    times: [0, 2],
    values: [0, 1],
  };
  assert.deepEqual(
    AutoMovieEngineMotionValidation.clipTrackShapeFaults(track, 2),
    [],
    "both clock boundaries are accepted",
  );

  function locations(faults: readonly IAutoMovieClipShapeFault[]): unknown[] {
    return faults.map(({ kind, field, value }) => [kind, field, value]);
  }
  assert.deepEqual(
    locations(
      AutoMovieEngineMotionValidation.clipTrackShapeFaults(
        {
          ...track,
          times: [-1, 3, 2, 2],
          values: [0, 0, 0, 0, 1, 1, 1, 1],
        },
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
    "clock bounds precede ordering and value-width faults",
  );
  assert.deepEqual(
    locations(
      AutoMovieEngineMotionValidation.clipTrackShapeFaults(
        { ...track, times: [], values: [] },
        2,
      ),
    ),
    [
      ["type", "times", []],
      ["type", "values", []],
    ],
    "each empty input is reported without trying to divide by it",
  );
  assert.deepEqual(
    locations(
      AutoMovieEngineMotionValidation.clipTrackShapeFaults(
        { ...track, times: [-1, 2] },
        0,
      ),
    ),
    [["temporal", "times[0]", -1]],
    "a nonpositive clip duration applies no upper bound to the track",
  );
});
