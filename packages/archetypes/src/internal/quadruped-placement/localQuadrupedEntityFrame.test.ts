import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { localQuadrupedEntityFrame } from "./localQuadrupedEntityFrame";

// A link at (1, 2, 3) turned a quarter turn about +Y.
const LINK: IAutoMovieRigidTransform = {
  position: { x: 1, y: 2, z: 3 },
  rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
};

describe("localQuadrupedEntityFrame", (): void => {
  test("re-expresses a model offset in the link's turned frame", (): void => {
    // One metre forward in the model is one metre along the link's -X: a quarter turn back about +Y.
    const local: IAutoMovieRigidTransform = localQuadrupedEntityFrame(LINK, {
      position: { x: 1, y: 2, z: 4 },
      rotation: LINK.rotation,
    });
    assert.ok(vclose(local.position, { x: -1, y: 0, z: 0 }, 1e-12));
    assert.ok(Math.abs(Math.abs(local.rotation.w) - 1) < 1e-12);
  });

  test("composes back with the link to the model frame", (): void => {
    const frame: IAutoMovieRigidTransform = {
      position: { x: -0.5, y: 0.25, z: 2 },
      rotation: AutoMovieEngineQuaternion.normalize({ x: 0.2, y: -0.4, z: 0.1, w: 0.9 }),
    };
    const local: IAutoMovieRigidTransform = localQuadrupedEntityFrame(LINK, frame);
    assert.ok(
      vclose(
        AutoMovieEngineVector3.add(
          LINK.position,
          AutoMovieEngineQuaternion.rotateVector(LINK.rotation, local.position),
        ),
        frame.position,
        1e-12,
      ),
    );
    const back = AutoMovieEngineQuaternion.multiply(LINK.rotation, local.rotation);
    const dot: number =
      back.x * frame.rotation.x + back.y * frame.rotation.y + back.z * frame.rotation.z + back.w * frame.rotation.w;
    assert.ok(Math.abs(Math.abs(dot) - 1) < 1e-12);
  });
});
