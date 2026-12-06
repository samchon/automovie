import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { EQUINE_HEAD_TRAJECTORY_CHECKS } from "./EQUINE_HEAD_TRAJECTORY_CHECKS";
import { EQUINE_HEAD_TRAJECTORY_TOUCH } from "./EQUINE_HEAD_TRAJECTORY_TOUCH";
import type { IEquineHeadReachBars } from "./IEquineHeadReachBars";
import type { IEquineHeadReachTurn } from "./IEquineHeadReachTurn";
import type { IEquineHeadTrajectoryClearance } from "./IEquineHeadTrajectoryClearance";
import { prepareClearanceEquineHeadTrajectory } from "./prepareClearanceEquineHeadTrajectory";
import { prepareObstacleEquineHeadTrajectory } from "./prepareObstacleEquineHeadTrajectory";
import { prepareLegEquineHeadTrajectory } from "./prepareLegEquineHeadTrajectory";
import { restEquineHeadTrajectory } from "./restEquineHeadTrajectory";

/** An upright neck from y 1 to the poll at 1.6, the head on up to its muzzle at 2.15. */
const BARS: IEquineHeadReachBars = {
  root: { x: 0, y: 1, z: 0 },
  neck: AutoMovieEngineQuaternion.identity(),
  poll: { x: 0, y: 1.6, z: 0 },
  head: AutoMovieEngineQuaternion.identity(),
  muzzle: 0.55,
  body: AutoMovieEngineQuaternion.identity(),
};
const RADII = { neck: 0.12, head: 0.1 };

describe("prepareClearanceEquineHeadTrajectory", (): void => {
  test("finds the least gap of the held neck and head and where it is", (): void => {
    // A vertical rail 0.5 m beside the neck's line, from y 0 to 1.3, reaches only the neck.
    const clearance = prepareClearanceEquineHeadTrajectory(BARS, RADII, [
      prepareObstacleEquineHeadTrajectory({ kind: "bar", id: "rail", from: { x: 0.5, y: 0, z: 0 }, to: { x: 0.5, y: 1.3, z: 0 }, radius: 0.05 }),
    ]);
    const rest: IEquineHeadReachTurn = restEquineHeadTrajectory();
    const least: IEquineHeadTrajectoryClearance = clearance(() => rest);
    assert.ok(nclose(least.gap, 0.5 - 0.12 - 0.05, 1e-12));
    assert.equal(least.where, "rail with the neck at share 0");
  });

  test("ends the head at the muzzle less its radius and lets only the end touch", (): void => {
    // A rail across the head's line 0.1095 m beyond its shortened end at y 2.05: 0.5 mm into the head capsule.
    const clearance = prepareClearanceEquineHeadTrajectory(BARS, RADII, [
      prepareObstacleEquineHeadTrajectory({ kind: "bar", id: "bit", from: { x: -1, y: 2.1595, z: 0 }, to: { x: 1, y: 2.1595, z: 0 }, radius: 0.01 }),
    ]);
    const rest: IEquineHeadReachTurn = restEquineHeadTrajectory();
    const held: IEquineHeadTrajectoryClearance = clearance(() => rest);
    assert.ok(nclose(held.gap, -0.0005, 1e-12));
    assert.equal(held.where, "bit with the head at share 0");
    // Hanging the neck straight down until the last share: only the touching end remains.
    const down: IEquineHeadReachTurn = { neck: { x: 0, y: 0, z: 1, w: 0 }, head: { x: 0, y: 0, z: 1, w: 0 } };
    const arriving: IEquineHeadTrajectoryClearance = clearance((share: number) => (share === 1 ? rest : down));
    assert.ok(nclose(arriving.gap, -0.0005 + EQUINE_HEAD_TRAJECTORY_TOUCH, 1e-12));
    assert.equal(arriving.where, "bit with the head at share 1");
  });

  test("checks every share of a moving trajectory, both ends included", (): void => {
    const shares: number[] = [];
    const leg = prepareLegEquineHeadTrajectory(restEquineHeadTrajectory(), restEquineHeadTrajectory());
    const clearance = prepareClearanceEquineHeadTrajectory(BARS, RADII, []);
    const least: IEquineHeadTrajectoryClearance = clearance((share: number) => {
      shares.push(share);
      return leg(share);
    });
    assert.equal(least.gap, Infinity);
    assert.equal(shares.length, EQUINE_HEAD_TRAJECTORY_CHECKS + 1);
    assert.equal(shares[0], 0);
    assert.equal(shares[shares.length - 1], 1);
  });
});
