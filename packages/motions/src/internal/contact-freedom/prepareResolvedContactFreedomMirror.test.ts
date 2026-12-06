import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionFrameTarget,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanContactFreedomMirrored } from "./prepareHumanContactFreedomMirrored";
import { prepareResolvedContactFreedomMirror } from "./prepareResolvedContactFreedomMirror";

describe("prepareResolvedContactFreedomMirror", () => {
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
  const flip = (v: { x: number; y: number; z: number }) => ({ x: -v.x, y: v.y, z: v.z });

  test("mirrors a resolved freedom as the mirrored reader does", () => {
    const mirror = prepareResolvedContactFreedomMirror(flip);
    const reference = prepareHumanContactFreedomMirrored(flip);
    for (const freedom of resolved) assert.deepEqual(mirror(freedom), reference(freedom));
  });

  test("refuses a freedom whose frame is not resolved at each mirror, not at binding", () => {
    const mirror = prepareResolvedContactFreedomMirror(flip);
    for (const freedom of unresolved) assert.throws(() => mirror(freedom), refused);
  });
});
