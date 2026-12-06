import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { qclose } from "../../../../../tooling/test-runner/src/support/numeric/qclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { placeHumanHeldProp } from "./placeHumanHeldProp";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const HALF_TURN: IAutoMovieQuaternion = { x: 0, y: 0, z: 1, w: 0 };
const HAND: IAutoMovieRigidTransform = {
  position: { x: 4, y: 5, z: 6 },
  rotation: HALF_TURN,
};

test("places the offset in the displayed grip frame", () => {
  // p_world = p_hand + R_hand p_offset: a half turn about z maps (1, 2, 3) to
  // (-1, -2, 3); two half turns compose to the identity.
  const posed = placeHumanHeldProp(HAND, {
    position: { x: 1, y: 2, z: 3 },
    rotation: HALF_TURN,
  });
  assert.deepEqual(posed.position, { x: 3, y: 3, z: 9 });
  assert.ok(qclose(posed.rotation, IDENTITY, 1e-12));
});
