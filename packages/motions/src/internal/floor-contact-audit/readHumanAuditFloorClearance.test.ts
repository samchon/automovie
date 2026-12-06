import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IHumanAuditGroundPlane } from "./IHumanAuditGroundPlane";
import { readHumanAuditFloorClearance } from "./readHumanAuditFloorClearance";

describe("readHumanAuditFloorClearance", (): void => {
  const point: IAutoMovieVector3 = { x: 0, y: 0.25, z: 0 };

  test("reads the height above a level floor", (): void => {
    assert.equal(readHumanAuditFloorClearance(0, point), 0.25);
    assert.equal(readHumanAuditFloorClearance(0.5, point), -0.25);
  });

  test("puts a point below a seam only when it is below every candidate", (): void => {
    // A slope rising with x: clearance is the height over the plane at the point.
  const slope: IHumanAuditGroundPlane = {
    clearance: (p: IAutoMovieVector3): number => p.y - p.x,
    pose: (world: IAutoMovieRigidTransform): IAutoMovieRigidTransform => world,
  };
    assert.equal(readHumanAuditFloorClearance([0.5, slope], point), 0.25);
    assert.equal(readHumanAuditFloorClearance([0.5, 0.75], point), -0.25);
    assert.equal(
      readHumanAuditFloorClearance([slope], { x: 1, y: 0.25, z: 0 }),
      -0.75,
    );
  });
});
