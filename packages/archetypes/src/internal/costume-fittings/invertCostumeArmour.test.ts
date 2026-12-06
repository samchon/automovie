import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { invertCostumeArmour } from "./invertCostumeArmour";

function apply(frame: IAutoMovieTransform, p: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    frame.translation,
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, p),
  );
}

describe("invertCostumeArmour", (): void => {
  test("undoes a rigid frame on any point, both ways round", (): void => {
    const frame: IAutoMovieTransform = {
      translation: { x: 0.3, y: 1.2, z: -0.4 },
      rotation: AutoMovieEngineQuaternion.normalize({ x: 0.2, y: -0.5, z: 0.1, w: 0.8 }),
      scale: { x: 1, y: 1, z: 1 },
    };
    const inverse: IAutoMovieTransform = invertCostumeArmour(frame);
    assert.deepEqual(inverse.scale, { x: 1, y: 1, z: 1 });
    for (const p of [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: -2, z: 0.5 },
    ]) {
      assert.ok(vclose(apply(inverse, apply(frame, p)), p, 1e-12));
      assert.ok(vclose(apply(frame, apply(inverse, p)), p, 1e-12));
    }
  });
});
