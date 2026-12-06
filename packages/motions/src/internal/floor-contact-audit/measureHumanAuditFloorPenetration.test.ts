import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IHumanAuditGroundPlane } from "./IHumanAuditGroundPlane";
import { measureHumanAuditFloorPenetration } from "./measureHumanAuditFloorPenetration";

describe("measureHumanAuditFloorPenetration", (): void => {
  // A 0.125 m sphere: its lowest point is its centre's height less the radius.
  const lowest = (pose: IAutoMovieRigidTransform): number => pose.position.y - 0.125;
  const pose: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0.25, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  // A plane 0.5 m up, read in its own frame.
  const raised: IHumanAuditGroundPlane = {
    clearance: (): number => 0,
    pose: (world: IAutoMovieRigidTransform): IAutoMovieRigidTransform => ({
      ...world,
      position: { ...world.position, y: world.position.y - 0.5 },
    }),
  };

  test("reads a level floor's depth above the lowest point", (): void => {
    assert.equal(measureHumanAuditFloorPenetration(0, pose, lowest), -0.125);
    assert.equal(measureHumanAuditFloorPenetration(0.25, pose, lowest), 0.125);
  });

  test("reads a plane's depth in its own frame", (): void => {
    assert.equal(measureHumanAuditFloorPenetration([raised], pose, lowest), 0.375);
  });

  test("takes the least depth across a seam's candidates", (): void => {
    assert.equal(measureHumanAuditFloorPenetration([raised, 0], pose, lowest), -0.125);
    assert.equal(measureHumanAuditFloorPenetration([0.25, raised], pose, lowest), 0.125);
  });
});
