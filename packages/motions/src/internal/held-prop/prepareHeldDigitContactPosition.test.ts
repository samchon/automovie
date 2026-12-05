import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";

import { prepareHeldDigitContactPosition } from "./prepareHeldDigitContactPosition";

const SITE: IAutoMovieAffordance = {
  id: "pad",
  kind: "surface",
  extent: null,
  frame: {
    translation: { x: 3, y: 3, z: 4 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  },
};

const JOINT_FRAME: IAutoMovieAffordance["frame"] = {
  translation: { x: 2, y: 3, z: 4 },
  rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
  scale: { x: 1, y: 1, z: 1 },
};

test("turns a digit contact about the oriented hinge pivot", (): void => {
  const read = prepareHeldDigitContactPosition(
    { id: "lever", kind: "hinge", extent: null, frame: JOINT_FRAME },
    SITE,
  );
  const point = read(90);
  // The hinge's local +Y is +Z in the prop, rotating lever +X to +Y.
  assert.ok(Math.abs(point.x - 2) < 1e-12);
  assert.ok(Math.abs(point.y - 4) < 1e-12);
  assert.ok(Math.abs(point.z - 4) < 1e-12);
  assert.deepEqual(read(0), SITE.frame.translation);
});

test("slides a digit contact along the articulated local X axis", (): void => {
  const read = prepareHeldDigitContactPosition(
    {
      id: "slider",
      kind: "slider",
      extent: null,
      frame: {
        ...JOINT_FRAME,
        rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
      },
    },
    SITE,
  );
  const point = read(-0.25);
  assert.ok(Math.abs(point.x - 3) < 1e-12);
  assert.ok(Math.abs(point.y - 2.75) < 1e-12);
  assert.ok(Math.abs(point.z - 4) < 1e-12);
});
