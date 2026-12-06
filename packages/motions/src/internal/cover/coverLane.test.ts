import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { coverLane } from "./coverLane";

describe("coverLane", () => {
  const face = {
    center: { x: 1, y: 0.5, z: 2 },
    normal: { x: 0, y: 0, z: -1 },
    axis: { x: 1, y: 0, z: 0 },
    half: 0.8,
  };

  test("stands off the face along its normal and slides along its axis, unturned", () => {
    assert.deepEqual(coverLane(face, 0.5, 0.25), {
      type: "world",
      transform: { position: { x: 1.25, y: 0.5, z: 1.5 }, rotation: AutoMovieEngineQuaternion.identity() },
    });
  });

  test("sits at the face's centre with no gap and no slide", () => {
    assert.deepEqual(coverLane(face, 0, 0), {
      type: "world",
      transform: { position: face.center, rotation: AutoMovieEngineQuaternion.identity() },
    });
  });
});
