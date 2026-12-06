import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieTransform } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { headingEquineLunge } from "./headingEquineLunge";

function placed(degrees: number): IAutoMovieTransform {
  return {
    translation: { x: 3, y: 0, z: -2 },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(degrees),
    scale: { x: 1, y: 1, z: 1 },
  };
}

describe("headingEquineLunge", (): void => {
  test("reads a yaw as degrees from +Z toward +X", (): void => {
    assert.ok(nclose(headingEquineLunge(placed(0)), 0, 1e-12));
    assert.ok(nclose(headingEquineLunge(placed(90)), 90, 1e-12));
    assert.ok(nclose(headingEquineLunge(placed(-135)), -135, 1e-12));
  });

  test("wraps a heading past a half turn", (): void => {
    assert.ok(nclose(headingEquineLunge(placed(200)), -160, 1e-9));
  });
});
