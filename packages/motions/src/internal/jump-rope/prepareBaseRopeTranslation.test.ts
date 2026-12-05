import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareBaseRopeTranslation } from "./prepareBaseRopeTranslation";
import { readBaseRopeTranslation } from "./readBaseRopeTranslation";

const FRAME: IAutoMovieRigidTransform = {
  position: { x: 1, y: 2, z: -3 },
  rotation: { x: 0, y: 0, z: 0, w: 2 },
};

test("translates the anchor by its floor velocity and certifies that velocity", () => {
  const velocity = { x: 0.09, y: 0, z: -0.04 };
  const motion = prepareBaseRopeTranslation({ frame: FRAME, velocity });
  // Film seconds 0, 2.5 and -1 read origin + velocity * t: the material
  // station is affine in film time on both sides of zero.
  for (const t of [0, 2.5, -1])
    assert.deepEqual(motion(t), {
      position: {
        x: FRAME.position.x + velocity.x * t,
        y: FRAME.position.y,
        z: FRAME.position.z + velocity.z * t,
      },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    });
  assert.deepEqual(readBaseRopeTranslation(motion), velocity);
  assert.equal(readBaseRopeTranslation((): IAutoMovieRigidTransform => FRAME), undefined);
});

test("refuses a climbing velocity and an anchor without an attitude", () => {
  for (const [props, axis] of [
    [{ frame: FRAME, velocity: { x: 0.09, y: 0.1, z: -0.04 } }, "velocity"],
    [
      {
        frame: { ...FRAME, rotation: { x: 0, y: 0, z: 0, w: 0 } },
        velocity: { x: 0.09, y: 0, z: -0.04 },
      },
      "frame",
    ],
  ] as const)
    assert.throws(
      () => prepareBaseRopeTranslation(props),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal && error.axis === axis,
    );
});
