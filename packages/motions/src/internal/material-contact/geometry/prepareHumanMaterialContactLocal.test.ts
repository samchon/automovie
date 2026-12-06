import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { vclose } from "../../../../../../tooling/test-runner/src/support/numeric/vclose";
import type { IHumanMaterialContactFace } from "./IHumanMaterialContactFace";
import { prepareHumanMaterialContactLocal } from "./prepareHumanMaterialContactLocal";

test("reads a world point in the face's frame: origin to zero, world +X to the face's +Z under a quarter turn", () => {
  const face = {
    frame: { position: { x: 1, y: 0.45, z: -1 }, rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90) },
  } as IHumanMaterialContactFace;
  const local = prepareHumanMaterialContactLocal(face);
  assert.ok(vclose(local(face.frame.position), { x: 0, y: 0, z: 0 }, 1e-15));
  assert.ok(vclose(local({ x: 1.2, y: 0.45, z: -1 }), { x: 0, y: 0, z: 0.2 }, 1e-12));
});
