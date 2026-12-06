import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { captureRefusal } from "../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { motionHumanBody } from "../../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanStandSettle } from "./IHumanStandSettle";
import { prepareRequireStandFloor } from "./prepareRequireStandFloor";

const grounded = motionActionContext(motionHumanBody("m-average"), {});
const airborne = {
  ...grounded,
  entry: {
    ...grounded.entry,
    feet: {
      left: { ...grounded.entry.feet.left, planted: false },
      right: { ...grounded.entry.feet.right, planted: false },
    },
  },
};
const stand = { from: { x: 0, y: 2, z: 0 }, middle: { x: 0, y: 1, z: 0 } } as IHumanStandSettle;

test("refuses an airborne stand whose settle would fall faster than gravity", () => {
  // A minimum-jerk drop of 1 m peaks at (10 / sqrt 3) / d^2 m/s^2: 23 at half a second, 1.4 at two.
  const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () => prepareRequireStandFloor(airborne, stand)(0.5));
  assert.equal(refusal?.kind, "base");
  assert.equal(refusal?.value, 1);
  prepareRequireStandFloor(airborne, stand)(2);
});

test("admits any settle with a foot planted", () => {
  prepareRequireStandFloor(grounded, stand)(0.01);
});
