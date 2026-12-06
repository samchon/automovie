import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMoviePrimitiveShape,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { halfEquineBar } from "./halfEquineBar";

function part(
  shape: IAutoMoviePrimitiveShape,
  rotation: IAutoMovieQuaternion,
): IAutoMovieModelPart {
  return {
    id: "bar",
    name: null,
    geometry: { type: "primitive", shape },
    material: null,
    attachedBone: null,
    transform: {
      translation: { x: 4, y: 5, z: 6 },
      rotation,
      scale: { x: 1, y: 1, z: 1 },
    },
  };
}

describe("halfEquineBar", (): void => {
  test("points half the height along an upright bar's +Y", (): void => {
    assert.ok(
      vclose(
        halfEquineBar(part({ type: "capsule", radius: 0.1, height: 0.6 }), AutoMovieEngineQuaternion.identity()),
        { x: 0, y: 0.3, z: 0 },
        1e-15,
      ),
    );
  });

  test("turns with the bar: a quarter turn about +X carries +Y to +Z", (): void => {
    const quarter: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90);
    assert.ok(
      vclose(halfEquineBar(part({ type: "cylinder", radius: 0.1, height: 2 }), quarter), { x: 0, y: 0, z: 1 }, 1e-12),
    );
  });

  test("gives a part with no bar height the zero vector", (): void => {
    assert.ok(
      vclose(halfEquineBar(part({ type: "sphere", radius: 0.3 }), AutoMovieEngineQuaternion.identity()), { x: 0, y: 0, z: 0 }, 0),
    );
  });
});
