import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { transformPosture } from "./transformPosture";

/** A posture whose yaw records the second it was read at. */
function at(t: number): IAutoMovieMotionHumanPosture {
  return {
    root: { x: 0, y: 1, z: 0 },
    yaw: t,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
}

/** Raise the root by the second, so the transform's own reading shows. */
function lift(
  posture: IAutoMovieMotionHumanPosture,
  t: number,
): IAutoMovieMotionHumanPosture {
  return { ...posture, root: { ...posture.root, y: posture.root.y + t } };
}

describe("transformPosture", () => {
  test("transforms every full read at its own second", () => {
    const plan: Pick<IAutoMovieMotionHumanActionPlan, "posture" | "preparePosture"> =
      transformPosture({ posture: at }, lift);
    for (const t of [0, 0.25, 2])
      assert.deepEqual(plan.posture(t), {
        ...at(t),
        root: { x: 0, y: 1 + t, z: 0 },
      });
    assert.equal(plan.preparePosture, undefined);
    assert.equal("preparePosture" in plan, false);
  });

  test("transforms the selective reads a plan prepares, per channel demand", () => {
    const demands: (readonly AutoMovieMotionHumanChannel[])[] = [];
    const plan: Pick<IAutoMovieMotionHumanActionPlan, "posture" | "preparePosture"> =
      transformPosture(
        {
          posture: at,
          preparePosture: (
            channels: readonly AutoMovieMotionHumanChannel[],
          ): IAutoMovieMotionHumanActionPlan.Read => {
            demands.push(channels);
            return (t: number): IAutoMovieMotionHumanPosture => ({
              ...at(t),
              pitch: channels.length,
            });
          },
        },
        lift,
      );
    const read: IAutoMovieMotionHumanActionPlan.Read = plan.preparePosture!([
      "root",
      "trunk",
    ]);
    assert.deepEqual(demands, [["root", "trunk"]]);
    assert.deepEqual(read(0.5), {
      ...at(0.5),
      pitch: 2,
      root: { x: 0, y: 1.5, z: 0 },
    });
  });
});
