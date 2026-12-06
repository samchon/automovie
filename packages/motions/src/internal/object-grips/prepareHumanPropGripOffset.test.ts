import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanPropGripOffset } from "./prepareHumanPropGripOffset";

const HALF_TURN: IAutoMovieQuaternion = { x: 0, y: 0, z: 1, w: 0 };
const HAND: IAutoMovieRigidTransform = {
  position: { x: 4, y: 5, z: 6 },
  rotation: HALF_TURN,
};

test("inverts a fixed grip offset and reads live offsets at the given hand", () => {
  // The socket in prop space is inv(R) * (-p): a half turn about z maps
  // (-1, -2, -3) to (1, 2, -3).
  const fixed = prepareHumanPropGripOffset({
    position: { x: 1, y: 2, z: 3 },
    rotation: HALF_TURN,
  });
  assert.deepEqual(fixed.fixed, {
    point: { x: 1, y: 2, z: -3 },
    rotation: HALF_TURN,
  });
  assert.equal(fixed.read(HAND), fixed.fixed);

  const live = prepareHumanPropGripOffset<[number]>((hand, extent) => ({
    position: { x: hand.position.x - extent, y: 2, z: 3 },
    rotation: HALF_TURN,
  }));
  assert.equal(live.fixed, undefined);
  assert.deepEqual(live.read(HAND, 1).point, { x: 3, y: 2, z: -3 });
  assert.deepEqual(live.read(HAND, 2).point, { x: 2, y: 2, z: -3 });
});
