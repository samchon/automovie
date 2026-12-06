import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieResolvedBone } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { qclose } from "../../../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../../../tooling/test-runner/src/support/numeric/vclose";
import { prepareLocal } from "./prepareLocal";

test("reads a point in the bone's frame and keeps the inverse turn", () => {
  const rotation = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
  const bone = { worldPosition: { x: 0, y: 1, z: 0 }, worldRotation: rotation } as IAutoMovieResolvedBone;
  const local = prepareLocal(bone);
  assert.ok(qclose(AutoMovieEngineQuaternion.multiply(rotation, local.unturn), AutoMovieEngineQuaternion.identity(), 1e-15));
  assert.ok(vclose(local.local({ x: 0.5, y: 1, z: 0 }), { x: 0, y: 0, z: 0.5 }, 1e-12));
});
