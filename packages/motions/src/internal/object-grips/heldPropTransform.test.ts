import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { qclose } from "../../../../../test/src/features/internal/qclose";
import { assert, test } from "../../../../../test/src/support/unit";
import { placeHumanHeldProp } from "./placeHumanHeldProp";
import { prepareHumanPropGripOffset } from "./prepareHumanPropGripOffset";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const HALF_TURN: IAutoMovieQuaternion = { x: 0, y: 0, z: 1, w: 0 };
const HAND: IAutoMovieRigidTransform = {
  position: { x: 4, y: 5, z: 6 },
  rotation: HALF_TURN,
};

test("places the offset in the displayed grip frame", () => {
  const posed = placeHumanHeldProp(HAND, {
    position: { x: 1, y: 2, z: 3 },
    rotation: HALF_TURN,
  });
  assert.deepEqual(posed.position, { x: 3, y: 3, z: 9 });
  assert.ok(qclose(posed.rotation, IDENTITY, 1e-12));
});

test("inverts a fixed grip offset and reads live offsets at the given hand", () => {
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
