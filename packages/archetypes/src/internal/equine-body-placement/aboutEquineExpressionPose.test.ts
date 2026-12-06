import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieTransform } from "@automovie/interface";

import { qclose } from "../../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { aboutEquineExpressionPose } from "./aboutEquineExpressionPose";

const FRAME: IAutoMovieTransform = {
  translation: { x: 0, y: 1.5, z: 1 },
  rotation: AutoMovieEngineQuaternion.identity(),
  scale: { x: 1, y: 2, z: 1 },
};

describe("aboutEquineExpressionPose", (): void => {
  test("swings the frame about the pivot and turns it by the rotation", (): void => {
    const quarter: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90);
    const turned: IAutoMovieTransform = aboutEquineExpressionPose(FRAME, { x: 0, y: 1, z: 1 }, quarter);
    // 0.5 m above the pivot turns to 0.5 m forward of it.
    assert.ok(vclose(turned.translation, { x: 0, y: 1, z: 1.5 }, 1e-12));
    assert.ok(qclose(turned.rotation, quarter, 1e-12));
    assert.deepEqual(turned.scale, FRAME.scale);
  });

  test("keeps a frame centred on the pivot in place", (): void => {
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(-40);
    assert.ok(vclose(aboutEquineExpressionPose(FRAME, FRAME.translation, turn).translation, FRAME.translation, 1e-12));
  });
});
