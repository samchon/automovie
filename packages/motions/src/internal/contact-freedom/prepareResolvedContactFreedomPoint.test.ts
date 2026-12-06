import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionFrameTarget,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanContactFreedomPoint } from "./prepareHumanContactFreedomPoint";
import { prepareResolvedContactFreedomPoint } from "./prepareResolvedContactFreedomPoint";

describe("prepareResolvedContactFreedomPoint", () => {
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
  const site = { x: 0.02, y: -0.01, z: 0.08 };
  const asked = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
  const hand = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
  const contact = { x: 0.3, y: 1.1, z: 0.2 };

  test("places a contact as the resolved freedom's point reader does", () => {
    for (const freedom of [...resolved, undefined])
      assert.deepEqual(
        prepareResolvedContactFreedomPoint(site, asked, freedom)(contact, hand),
        prepareHumanContactFreedomPoint(site, asked, freedom)(contact, hand),
      );
  });

  test("refuses a freedom whose frame is not resolved before binding it", () => {
    for (const freedom of unresolved)
      assert.throws(() => prepareResolvedContactFreedomPoint(site, asked, freedom), refused);
  });
});
