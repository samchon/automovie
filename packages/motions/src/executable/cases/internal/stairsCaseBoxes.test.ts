import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieMotionHumanClimbStairsFlight,
} from "@automovie/interface";

import type { IMotionCaptureCase } from "../../internal/IMotionCaptureCase";
import { stairsCaseBoxes } from "./stairsCaseBoxes";

describe("executable stairs case boxes", () => {
  /**
   * `stairsCaseBoxes` draws a flight's treads as blocks 0.9 m wide from 2 cm
   * below the flight's lowest level to each tread's height, the last tread
   * running a second tread's depth on as the landing, and going down the floor
   * 0.8 m behind the first nosing.
   *
   * Two 170 mm risers on 280 mm treads (2010 ADA 504.2), the first nosing 0.5 m
   * ahead, unturned.
   *
   * Scenarios:
   *
   * 1. Up: the first tread spans 0.5 to 0.78 m at 0.17 m, its block from -0.02 m;
   *    the top tread and landing span 0.78 to 1.34 m at 0.34 m.
   * 2. Down: two treads sunk below the floor and the floor block behind, from -0.36
   *    m.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Defines displayed tread extents, landing depth and descending floor cover.
   * @evidence contracts/development/testing.md#behavioral-verification Builds blocks for an ascending and descending two-riser flight from the same fixed stair profile.
   * @evidence contracts/development/testing.md#independent-expectations A 0.17 m riser and 0.28 m tread give first span [0.5, 0.78] and upper span [0.78, 1.34], with expected heights and the independent descending floor extent.
   */
  test("`stairsCaseBoxes` draws a flight's treads as blocks 0.9 m wide from 2 cm below the flight's lowest level to each tread's height, the last tread running a second tread's depth on as the landing, and going down the floor 0.8 m behind the first nosing", () => {
    function flight(
      direction: "up" | "down",
    ): IAutoMovieMotionHumanClimbStairsFlight.IFlight {
      return {
        frame: { origin: { x: 0, y: 0, z: 0 }, yaw: 0 },
        first: 0.5,
        count: 2,
        riser: 0.17,
        tread: 0.28,
        direction,
      };
    }
    function box(
      got: NonNullable<IMotionCaptureCase["boxes"]>[number],
      centre: [number, number],
      half: [number, number],
    ): boolean {
      return (
        vclose(got.centre, { x: 0, y: centre[0], z: centre[1] }, 1e-12) &&
        nclose(got.half.x, 0.45, 1e-12) &&
        nclose(got.half.y, half[0], 1e-12) &&
        nclose(got.half.z, half[1], 1e-12)
      );
    }
    const up: NonNullable<IMotionCaptureCase["boxes"]> = stairsCaseBoxes(
      flight("up"),
    );
    const down: NonNullable<IMotionCaptureCase["boxes"]> = stairsCaseBoxes(
      flight("down"),
    );
    assert.ok(up.length === 2 &&
        box(up[0]!, [0.075, 0.64], [0.095, 0.14]) &&
        box(up[1]!, [0.16, 1.06], [0.18, 0.28]), "the treads and the landing up");
    assert.ok(down.length === 3 &&
        box(down[0]!, [-0.265, 0.64], [0.095, 0.14]) &&
        box(down[2]!, [-0.18, 0.1], [0.18, 0.4]), "the treads and the floor down");
  });
});
