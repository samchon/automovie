import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IHumanAuditGroundPlane } from "./IHumanAuditGroundPlane";
import type { HumanAuditFloor } from "./HumanAuditFloor";
import { readLowerHumanAuditFloor } from "./readLowerHumanAuditFloor";

describe("readLowerHumanAuditFloor", (): void => {
  // A slope rising with x: clearance is the height over the plane at the point.
  const slope: IHumanAuditGroundPlane = {
    clearance: (p: IAutoMovieVector3): number => p.y - p.x,
    pose: (world: IAutoMovieRigidTransform): IAutoMovieRigidTransform => world,
  };
  const planes: HumanAuditFloor = [slope];

  test("keeps the floor when the other window supplies none", (): void => {
    assert.equal(readLowerHumanAuditFloor(0.5, null), 0.5);
    assert.equal(readLowerHumanAuditFloor(planes, null), planes);
  });

  test("collapses two level floors to the lower one", (): void => {
    assert.equal(readLowerHumanAuditFloor(0.5, 0.25), 0.25);
    assert.equal(readLowerHumanAuditFloor(-0.25, 0.25), -0.25);
  });

  test("keeps one plane set for itself and lists both floors otherwise", (): void => {
    assert.equal(readLowerHumanAuditFloor(planes, planes), planes);
    assert.deepEqual(readLowerHumanAuditFloor(0.5, planes), [0.5, slope]);
    assert.deepEqual(readLowerHumanAuditFloor(planes, 0.5), [slope, 0.5]);
  });
});
