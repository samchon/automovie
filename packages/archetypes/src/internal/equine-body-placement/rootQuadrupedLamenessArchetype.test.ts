import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieModelPart, IAutoMoviePrimitiveShape, IAutoMovieQuaternion } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { rootQuadrupedLamenessArchetype } from "./rootQuadrupedLamenessArchetype";

function part(shape: IAutoMoviePrimitiveShape, rotation: IAutoMovieQuaternion): IAutoMovieModelPart {
  return {
    id: "neck",
    name: null,
    geometry: { type: "primitive", shape },
    material: null,
    attachedBone: null,
    transform: { translation: { x: 0, y: 1.4, z: 0.8 }, rotation, scale: { x: 1, y: 1, z: 1 } },
  };
}

describe("rootQuadrupedLamenessArchetype", (): void => {
  test("lies half the height down the bar's local -Y", (): void => {
    assert.ok(vclose(rootQuadrupedLamenessArchetype([part({ type: "capsule", radius: 0.1, height: 0.6 }, AutoMovieEngineQuaternion.identity())], "neck"), { x: 0, y: 1.1, z: 0.8 }, 1e-12));
    // A neck pitched forward a quarter turn about +X roots behind its centre.
    const pitched: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90);
    assert.ok(vclose(rootQuadrupedLamenessArchetype([part({ type: "box", width: 0.2, height: 0.4, depth: 0.2 }, pitched)], "neck"), { x: 0, y: 1.4, z: 0.6 }, 1e-12));
  });

  test("roots a sphere at its centre", (): void => {
    assert.ok(vclose(rootQuadrupedLamenessArchetype([part({ type: "sphere", radius: 0.2 }, AutoMovieEngineQuaternion.identity())], "neck"), { x: 0, y: 1.4, z: 0.8 }, 0));
  });
});
