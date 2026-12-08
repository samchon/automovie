import { throwsError, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { prepareHumanHandDirection } from "./prepareHumanHandDirection";
import { prepareSolveHumanHandDirection } from "./prepareSolveHumanHandDirection";
import { assertDeepClose } from "../test/motions/assertDeepClose";

/** Rounding of a heading's turn. */
const ROUNDING: number = 1e-15;

/**
 * `HumanHandDirection` is a hand's named direction as a world unit vector for a
 * performer heading `yaw`: an axis of the floor frame, `out` toward the acting
 * hand's side (+X for the left at heading 0, −X for the right) and `in` the
 * other way; a share of the way between two axes, normalized; or explicit out,
 * up and forward components, normalized; turned by the heading about +Y. A
 * share outside [0, 1], two opposite axes, an explicit direction of no length
 * or no source are refused. `prepare` reads the same axes.
 *
 * Scenarios:
 *
 * 1. At heading 0: the left hand's out +X, the right's −X, forward +Z.
 * 2. At heading 90: forward is +X, the left's out −Z.
 * 3. Halfway from forward to up: (0, 1, 1)/√2; explicit (out 1, up 0, forward 1)
 *    for the right hand: (−1, 0, 1)/√2.
 * 4. The refusals.
 * 5. Prepared axes use the current yaw and each read returns its own vector.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines named, interpolated and explicit unit directions in the current hand and yaw frame.
 * @evidence contracts/development/testing.md#behavioral-verification Tests both acting sides, exact yaw and mixed axes, submits invalid vectors and mutates one prepared result.
 * @evidence contracts/development/testing.md#independent-expectations Quarter turns fix signs of world axes and diagonal combinations normalize by √2. Opposite axes and zero vectors cannot define a unit direction.
 */
describe("prepareSolveHumanHandDirection", () => {
  test("reads a named hand direction as a world unit vector for the performer's heading", () => {
    const r: number = Math.SQRT1_2;

    // 1. Heading 0.
    assert.ok(vclose(
        prepareSolveHumanHandDirection("left", { type: "axis", axis: "out" })(0),
        { x: 1, y: 0, z: 0 },
        ROUNDING,
      ) &&
        vclose(
          prepareSolveHumanHandDirection("right", "out")(0),
          { x: -1, y: 0, z: 0 },
          ROUNDING,
        ) &&
        vclose(
          prepareSolveHumanHandDirection("right", "in")(0),
          { x: 1, y: 0, z: 0 },
          ROUNDING,
        ) &&
        vclose(
          prepareSolveHumanHandDirection("left", "forward")(0),
          { x: 0, y: 0, z: 1 },
          ROUNDING,
        ), "the floor axes");

    // 2. Heading 90.
    assert.ok(vclose(
        prepareSolveHumanHandDirection("left", "forward")(90),
        { x: 1, y: 0, z: 0 },
        ROUNDING,
      ) &&
        vclose(
          prepareSolveHumanHandDirection("left", "out")(90),
          { x: 0, y: 0, z: -1 },
          ROUNDING,
        ), "turned by the heading");

    // 3. Between and explicit.
    assert.ok(vclose(
        prepareSolveHumanHandDirection("left", {
          type: "between",
          between: ["forward", "up"],
          share: 0.5,
        })(0),
        { x: 0, y: r, z: r },
        ROUNDING,
      ) &&
        vclose(
          prepareSolveHumanHandDirection("right", {
            type: "explicit",
            explicit: { out: 1, up: 0, forward: 1 },
            source: "a cue",
          })(0),
          { x: -r, y: 0, z: r },
          ROUNDING,
        ), "between two axes, and explicit components");

    // 4. Refusals.
    assert.ok(throwsError((): unknown =>
        prepareSolveHumanHandDirection("left", {
          between: ["forward", "up"],
          share: 1.5,
        })(0),
      ) &&
        throwsError(
          (): unknown =>
            prepareSolveHumanHandDirection("left", {
              between: ["up", "down"],
              share: 0.5,
            })(0),
          "opposite",
        ) &&
        throwsError((): unknown =>
          prepareSolveHumanHandDirection("left", {
            explicit: { out: 0, up: 0, forward: 0 },
            source: "a cue",
          })(0),
        ) &&
        throwsError(
          (): unknown =>
            prepareSolveHumanHandDirection("left", {
              explicit: { out: 1, up: 0, forward: 0 },
              source: " ",
            })(0),
          "source",
        ), "invalid directions");

    assertDeepClose(prepareSolveHumanHandDirection("left", {
        between: ["forward", "up"],
        share: 0.5,
      })(0), prepareSolveHumanHandDirection("left", {
        type: "between",
        between: ["forward", "up"],
        share: 0.5,
      })(0), "a saved untagged between keeps both axes and its share");

    // 5. Prepared.
    const right: ReturnType<typeof prepareHumanHandDirection> =
      prepareHumanHandDirection("right");
    const left: ReturnType<typeof prepareHumanHandDirection> =
      prepareHumanHandDirection("left");
    const given: IAutoMovieVector3 = right("out")(90);
    const outward: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    const initial: boolean = vclose(given, outward, ROUNDING);
    given.z = 8;
    assert.ok(initial &&
        vclose(right("out")(-90), { x: 0, y: 0, z: -1 }, ROUNDING) &&
        vclose(right("forward")(-90), { x: -1, y: 0, z: 0 }, ROUNDING) &&
        vclose(right("out")(90), outward, ROUNDING) &&
        vclose(left("out")(90), { x: 0, y: 0, z: -1 }, ROUNDING) &&
        vclose(right("in")(90), { x: 0, y: 0, z: -1 }, ROUNDING) &&
        vclose(right("back")(180), { x: 0, y: 0, z: 1 }, ROUNDING) &&
        vclose(right("up")(37), { x: 0, y: 1, z: 0 }, ROUNDING) &&
        vclose(left("down")(-120), { x: 0, y: -1, z: 0 }, ROUNDING), "prepared axes follow the requested heading independently");
  });
});
