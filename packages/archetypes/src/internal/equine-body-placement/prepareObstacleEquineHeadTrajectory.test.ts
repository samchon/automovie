import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IEquineHeadTrajectoryPreparedObstacle } from "./IEquineHeadTrajectoryPreparedObstacle";
import { prepareObstacleEquineHeadTrajectory } from "./prepareObstacleEquineHeadTrajectory";

describe("prepareObstacleEquineHeadTrajectory", (): void => {
  test("separates a capsule from a bar by the axis distance less both radii", (): void => {
    const bar: IEquineHeadTrajectoryPreparedObstacle = prepareObstacleEquineHeadTrajectory({
      kind: "bar",
      id: "rail",
      from: { x: 1, y: 0, z: -2 },
      to: { x: 1, y: 0, z: 2 },
      radius: 0.05,
    });
    assert.equal(bar.id, "rail");
    assert.ok(nclose(bar.gap({ x: 0, y: -1, z: 0 }, { x: 0, y: 1, z: 0 }, 0.1), 0.85, 1e-12));
    // Crossing axes overlap by both radii.
    assert.ok(nclose(bar.gap({ x: 1, y: -1, z: 0 }, { x: 1, y: 1, z: 0 }, 0.1), -0.15, 1e-12));
  });

  test("separates a capsule from a solid by its surface distance less the radius", (): void => {
    const solid: IEquineHeadTrajectoryPreparedObstacle = prepareObstacleEquineHeadTrajectory({
      kind: "solid",
      id: "barrel",
      shape: {
        id: "barrel",
        material: "obstacle",
        kind: "sphere",
        radius: 0.3,
        transform: { position: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
    });
    assert.equal(solid.id, "barrel");
    assert.ok(nclose(solid.gap({ x: 0, y: -1, z: 0 }, { x: 0, y: 1, z: 0 }, 0.1), 0.6, 1e-9));
  });
});
