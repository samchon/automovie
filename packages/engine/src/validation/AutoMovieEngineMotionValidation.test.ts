import type { IAutoMovieClipTrackShapeFaults } from "@automovie/interface";

import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { clipTrackShapeFaults } from "../internal/motion-validation/clipTrackShapeFaults";
import { AutoMovieEngineMotionValidation } from "../index";

test("clipTrackShapeFaults returns the internal owner's faults", (): void => {
  const track: IAutoMovieClipTrackShapeFaults.ITrack = {
    channel: { kind: "pointer", pointer: "/lights/key/intensity", valueType: "scalar" },
    interpolation: "linear",
    times: [-1, 3, 2],
    values: [0, 1],
  };
  assert.deepEqual(
    AutoMovieEngineMotionValidation.clipTrackShapeFaults(track, 2),
    clipTrackShapeFaults(track, 2),
  );
});
