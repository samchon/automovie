import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieModelPart, IAutoMoviePrimitiveShape, IAutoMovieTransform } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { startEquineExpressionPose } from "./startEquineExpressionPose";

function part(shape: IAutoMoviePrimitiveShape): IAutoMovieModelPart {
  return { id: "ear", name: null, geometry: { type: "primitive", shape }, material: null, attachedBone: null, transform: null };
}

/** The part's current frame: its +Y pitched forward to +Z. */
const FRAME: IAutoMovieTransform = {
  translation: { x: 0.05, y: 2, z: 1 },
  rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90),
  scale: { x: 1, y: 1, z: 1 },
};

describe("startEquineExpressionPose", (): void => {
  test("hangs a bar or a plate from the end of its turned local -Y", (): void => {
    assert.ok(vclose(startEquineExpressionPose(part({ type: "capsule", radius: 0.02, height: 0.2 }), FRAME), { x: 0.05, y: 2, z: 0.9 }, 1e-12));
    assert.ok(vclose(startEquineExpressionPose(part({ type: "box", width: 0.05, height: 0.14, depth: 0.01 }), FRAME), { x: 0.05, y: 2, z: 0.93 }, 1e-12));
  });

  test("hangs a part with no height from its centre", (): void => {
    assert.ok(vclose(startEquineExpressionPose(part({ type: "sphere", radius: 0.03 }), FRAME), FRAME.translation, 1e-15));
  });
});
