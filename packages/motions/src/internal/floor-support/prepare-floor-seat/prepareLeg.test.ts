import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IHumanFramePrepared } from "../../stair-contact/IHumanFramePrepared";
import { prepareLeg } from "./prepareLeg";

describe("prepareLeg", () => {
  const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
  // A floor frame translated to (1, 0, 2) with no turn.
  const floor: IHumanFramePrepared = {
    point: (local: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: local.x + 1,
      y: local.y,
      z: local.z + 2,
    }),
    local: (world: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: world.x - 1,
      y: world.y,
      z: world.z - 2,
    }),
    direction: (local: IAutoMovieVector3): IAutoMovieVector3 => local,
  };
  const bone = (
    name: IAutoMovieResolvedBone["bone"],
    worldPosition: IAutoMovieVector3,
  ): IAutoMovieResolvedBone => ({
    bone: name,
    localRotation: IDENTITY,
    worldPosition,
    worldRotation: IDENTITY,
  });
  const foot = bone("leftFoot", { x: 0.2, y: 0.1, z: 0.4 });
  const lower = bone("leftLowerLeg", { x: 0.2, y: 0.5, z: 0.3 });
  const leg = prepareLeg({ x: -0.1, y: 0.05, z: -0.3 }, { x: -0.1, y: 0.1, z: 0.2 });

  test("keeps the leg as its joints hold it at share zero", () => {
    const goal: IAutoMovieHumanLimbGoal = leg(floor, foot, lower, 0);
    assert.deepEqual(goal.point, foot.worldPosition);
    assert.deepEqual(goal.bend, lower.worldPosition);
  });

  test("puts the ankle and knee on their floor places at share one", () => {
    const goal: IAutoMovieHumanLimbGoal = leg(floor, foot, lower, 1);
    const close = (a: IAutoMovieVector3 | undefined, b: IAutoMovieVector3): boolean =>
      a !== undefined &&
      Math.abs(a.x - b.x) < 1e-12 &&
      Math.abs(a.y - b.y) < 1e-12 &&
      Math.abs(a.z - b.z) < 1e-12;
    assert.ok(close(goal.point, { x: 0.9, y: 0.05, z: 1.7 }));
    assert.ok(close(goal.bend, { x: 0.9, y: 0.1, z: 2.2 }));
  });

  test("moves both places linearly with the share", () => {
    const goal: IAutoMovieHumanLimbGoal = leg(floor, foot, lower, 0.5);
    // Midway from (0.2, 0.1, 0.4) to (0.9, 0.05, 1.7).
    assert.ok(Math.abs(goal.point!.x - 0.55) < 1e-12);
    assert.ok(Math.abs(goal.point!.y - 0.075) < 1e-12);
    assert.ok(Math.abs(goal.point!.z - 1.05) < 1e-12);
  });
});
