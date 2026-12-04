import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import type { IBarrierFootSwingPath } from "./IBarrierFootSwingPath";
import { prepareBarrierFootSwing } from "./prepareBarrierFootSwing";

const PATH: IBarrierFootSwingPath = {
  from: {
    ankle: { x: 0, y: 0, z: 1 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
  over: {
    ankle: { x: 2, y: 2, z: 2 },
    rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
  },
  to: {
    ankle: { x: 4, y: 0, z: 5 },
    rotation: { x: 0, y: 1, z: 0, w: 0 },
  },
};

test("passes through its exact clearance point and clamps either endpoint", () => {
  const swing = prepareBarrierFootSwing(PATH);
  assert.deepEqual(swing(1.5), PATH.to);
  const middle: IAutoMovieMotionHumanFoot.IPlacement = swing(0.5);
  assert.deepEqual(middle.ankle, PATH.over.ankle);
  near(middle.rotation.y, Math.SQRT1_2);
  near(middle.rotation.w, Math.SQRT1_2);
  assert.deepEqual(swing(-0.5), PATH.from);
});

test("eases a quarter of the swing before interpolating its path and turn", () => {
  const swing = prepareBarrierFootSwing(PATH);
  const placement: IAutoMovieMotionHumanFoot.IPlacement = swing(0.25);
  const share: number = 0.103515625;
  const position: IAutoMovieVector3 = placement.ankle;
  near(position.x, 4 * share);
  near(position.y, 8 * share * (1 - share));
  near(position.z, 1 + 4 * share * share);
  near(placement.rotation.y, Math.sin((Math.PI * share) / 2));
  near(placement.rotation.w, Math.cos((Math.PI * share) / 2));
});

/** Compare the exact fixture's normalized rotation or world-metre coordinate. */
function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${actual} ≈ ${expected}`);
}
