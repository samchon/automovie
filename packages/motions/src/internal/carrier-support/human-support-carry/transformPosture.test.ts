import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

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

  test("applies the transform to full and selective reads, each read once", () => {
    const rest: IAutoMovieMotionHumanPosture = at(0);
    let full: number = 0;
    let selective: number = 0;
    let prepared: number = 0;
    const plan: Pick<IAutoMovieMotionHumanActionPlan, "posture" | "preparePosture"> = {
      posture: () => {
        ++full;
        return rest;
      },
      preparePosture: () => {
        ++prepared;
        return () => {
          ++selective;
          return rest;
        };
      },
    };
    const raised = transformPosture(plan, lift);
    assert.equal(raised.posture(2).root.y, 3);
    const read = raised.preparePosture!(["root"]);
    assert.equal(prepared, 1);
    for (const t of [1, 0, 1]) assert.equal(read(t).root.y, 1 + t);
    assert.deepEqual([full, selective, prepared], [1, 3, 1]);
  });

  test("keeps a plan without selective reads without one", () => {
    const transformed = transformPosture({ posture: () => at(0) }, (posture) => posture);
    assert.ok(!("preparePosture" in transformed));
  });
});
