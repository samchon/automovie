import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { qclose } from "../../../../../tooling/test-runner/src/support/numeric/qclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanPropGripFit } from "./prepareHumanPropGripFit";
import { prepareHumanPropGripOffset } from "./prepareHumanPropGripOffset";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

test("aligns the prop's socket line and preserves up for opposite grips", () => {
  const fit = prepareHumanPropGripFit(
    prepareHumanPropGripOffset(offset(1)),
    prepareHumanPropGripOffset(offset(-1)),
  );
  const up = fit(hand(3, 3), hand(3, 5));
  assert.deepEqual(up.position, { x: 3, y: 4, z: 5 });
  assert.ok(qclose(up.rotation, {
    x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2,
  }, 1e-12));

  const reverse = fit(hand(4, 4), hand(2, 4));
  assert.deepEqual(reverse.position, { x: 3, y: 4, z: 5 });
  assert.ok(qclose(reverse.rotation, { x: 0, y: 1, z: 0, w: 0 }, 1e-12));
  assert.ok(qclose(fit(hand(3, 4), hand(3, 4)).rotation, IDENTITY, 1e-12));
});

test("resolves the live socket before placing the prop midpoint", () => {
  const fit = prepareHumanPropGripFit(
    prepareHumanPropGripOffset<[number]>((_hand, travel) => offset(1 + travel)),
    prepareHumanPropGripOffset<[number]>(offset(-1)),
  );
  // Shifting only the first local socket left by 2 shifts their midpoint left by 1.
  const first = hand(2, 4);
  const second = hand(4, 4);
  assert.deepEqual(fit(first, second, 0).position, { x: 3, y: 4, z: 5 });
  assert.deepEqual(fit(first, second, 2).position, { x: 4, y: 4, z: 5 });
  assert.deepEqual(fit(first, second, 0).position, { x: 3, y: 4, z: 5 });
});

function hand(x: number, y: number): IAutoMovieRigidTransform {
  return { position: { x, y, z: 5 }, rotation: IDENTITY };
}

function offset(x: number): IAutoMovieRigidTransform {
  return { position: { x, y: 0, z: 0 }, rotation: IDENTITY };
}
