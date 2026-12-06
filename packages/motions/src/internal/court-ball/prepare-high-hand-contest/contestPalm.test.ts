import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { vclose } from "../../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { contestPalm } from "./contestPalm";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("contestPalm", () => {
  test("turns the palm forward with the fingers up", async () => {
    const c: IAutoMovieMotionHumanActionContext = motionActionContext(await BODY, {});
    for (const side of ["left", "right"] as const satisfies AutoMovieHumanSide[]) {
      const goal: IAutoMovieMotionHumanEffectorGoal = contestPalm(c, side, 0.3, 0.1);
      assert.equal(goal.target.type, "offset");
      if (goal.target.type !== "offset") continue;
      const rotation: IAutoMovieQuaternion = goal.target.transform.rotation;
      // The palm's outward +Y faces the heading (+Z); the fingers' +Z point up.
      assert.ok(
        vclose(AutoMovieEngineQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 }), {
          x: 0,
          y: 0,
          z: 1,
        }),
      );
      assert.ok(
        vclose(AutoMovieEngineQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 1 }), {
          x: 0,
          y: 1,
          z: 0,
        }),
      );
    }
  });

  test("sets the hand on its own shoulder and tracks it live", async () => {
    const c: IAutoMovieMotionHumanActionContext = motionActionContext(await BODY, {});
    for (const side of ["left", "right"] as const satisfies AutoMovieHumanSide[]) {
      const goal: IAutoMovieMotionHumanEffectorGoal = contestPalm(c, side, 0.3, 0.1);
      assert.deepEqual(goal.effector, { type: "hand", side });
      assert.equal(goal.track, "live");
      assert.equal(goal.target.type, "offset");
      if (goal.target.type !== "offset") continue;
      assert.deepEqual(goal.target.of, { type: "place", name: "shoulder", side });
    }
  });

  test("raises and advances the palm with its height and forward shares", async () => {
    const c: IAutoMovieMotionHumanActionContext = motionActionContext(await BODY, {});
    function at(height: number, forward: number): IAutoMovieVector3 {
      const goal: IAutoMovieMotionHumanEffectorGoal = contestPalm(c, "right", height, forward);
      if (goal.target.type !== "offset") throw new Error("not an offset target");
      return goal.target.transform.position;
    }
    assert.ok(at(0.4, 0.1).y > at(0.2, 0.1).y);
    assert.ok(at(0.3, 0.3).z > at(0.3, 0.1).z);
  });
});
