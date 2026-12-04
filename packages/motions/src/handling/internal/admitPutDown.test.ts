import type {
  IAutoMovieMotionHumanPutDown,
  IAutoMovieMotionHumanPutDownPlacement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { admitPutDown } from "../../internal/put-down/admitPutDown";

describe("admitPutDown", () => {
  test("tags each saved destination and keeps its placement fields", () => {
    const to = { x: 0.25, y: 1, z: 0.5 };
    const on: IAutoMovieMotionHumanPutDown.IParamsOn = {
      bone: "hips",
      offset: {
        position: { x: 0.1, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
    const onto: IAutoMovieMotionHumanPutDown.IParamsOnto = {
      prop: "rack",
      point: "socket",
      via: "base",
    };
    const cases: readonly [
      IAutoMovieMotionHumanPutDown.IParams,
      IAutoMovieMotionHumanPutDownPlacement,
    ][] = [
      [
        { prop: "tool", hand: "left", to, yaw: 30 },
        { type: "world", prop: "tool", hand: "left", to, yaw: 30 },
      ],
      [
        { prop: "tool", on },
        { type: "bone", prop: "tool", on },
      ],
      [
        { prop: "tool", onto },
        { type: "socket", prop: "tool", onto },
      ],
    ];
    for (const [saved, expected] of cases)
      assert.deepEqual(admitPutDown(saved), expected);
  });
});
