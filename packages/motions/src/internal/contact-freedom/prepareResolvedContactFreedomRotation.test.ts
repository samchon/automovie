import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionFrameTarget,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanContactFreedomHeld } from "./prepareHumanContactFreedomHeld";
import { prepareResolvedContactFreedomRotation } from "./prepareResolvedContactFreedomRotation";

describe("prepareResolvedContactFreedomRotation", () => {
  const world: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const unresolved: readonly IAutoMovieMotionContactFreedom[] = [
    { type: "path", along: world, length: 1 },
    { type: "slab", normal: { x: 0, y: 1, z: 0 }, of: world },
  ];
  const Y = { x: 0, y: 1, z: 0 };
  const Z = { x: 0, y: 0, z: 1 };
  const resolved: readonly IAutoMovieMotionContactFreedom[] = [
    { type: "slab", normal: Y, turn: { from: -30, to: 45 }, bias: 10 },
    { type: "cone", axis: Z, from: 20, to: 60 },
    { type: "cylinder", axis: Z },
  ];
  function refused(error: unknown): boolean {
    return error instanceof AutoMovieMotionHumanRefusal && error.kind === "parameter";
  }
  const asked = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
  const hand = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };

  test("holds a rotation as the resolved freedom's held reader does", () => {
    for (const freedom of [...resolved, undefined])
      assert.deepEqual(
        prepareResolvedContactFreedomRotation(freedom)(asked, hand),
        prepareHumanContactFreedomHeld(freedom)(asked, hand),
      );
  });

  test("refuses a freedom whose frame is not resolved before binding it", () => {
    for (const freedom of unresolved)
      assert.throws(() => prepareResolvedContactFreedomRotation(freedom), refused);
  });
});
