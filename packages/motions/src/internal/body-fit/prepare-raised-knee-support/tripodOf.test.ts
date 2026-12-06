import type { IAutoMovieMotionHumanBodyFitTypes } from "@automovie/interface";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { tripodOf } from "./tripodOf";

describe("tripodOf", () => {
  const target = (x: number): IAutoMovieMotionHumanBodyFitTypes.ITarget => ({ bone: "hips", goal: { x, y: 0, z: 0 } });

  test("files each contact's target under its part, the first of each kept", () => {
    const targets = [target(0), target(1), target(2), target(3), target(4), target(5)];
    const tripod = tripodOf(
      [
        { part: "rightKnee", kind: "bear" },
        { part: "leftFoot", kind: "bear" },
        { part: "leftKnee", kind: "bear" },
        { part: "rightHand", kind: "bear" },
        { part: "leftFoot", kind: "bear" },
        { part: "leftHand", kind: "bear" },
      ],
      targets,
    );
    assert.deepEqual(tripod, {
      knee: { left: false, target: targets[0] },
      leftFoot: targets[1],
      rightHand: targets[3],
      leftHand: targets[5],
    });
  });

  test("ignores a seat, back or front contact", () => {
    assert.deepEqual(tripodOf([{ part: "seat", kind: "bear" }], [target(0)]), {});
  });
});
