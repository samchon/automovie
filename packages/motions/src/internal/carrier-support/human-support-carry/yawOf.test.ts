import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { yawOf } from "./yawOf";

describe("yawOf", () => {
  test("reads back the degrees of a turn about world up", () => {
    const about: (degrees: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
    for (const degrees of [0, 30, 90, 135, -45, -170])
      assert.ok(Math.abs(yawOf(about(degrees)) - degrees) < 1e-9, `${degrees}`);
  });

  test("reads the heading only, ignoring a pitch about the heading's side", () => {
    const heading: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(60);
    const pitch: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
      { x: 1, y: 0, z: 0 },
    )(-20);
    assert.ok(
      Math.abs(
        yawOf(AutoMovieEngineQuaternion.multiply(heading, pitch)) - 60,
      ) < 1e-9,
    );
  });
});
