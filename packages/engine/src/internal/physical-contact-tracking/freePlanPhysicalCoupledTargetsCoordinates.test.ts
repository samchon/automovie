import type { IAutoMoviePhysicalJoint } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { freePlanPhysicalCoupledTargetsCoordinates } from "./freePlanPhysicalCoupledTargetsCoordinates";

describe("freePlanPhysicalCoupledTargetsCoordinates", () => {
  test("counts the axes with an open range", () => {
    const joint = {
      axes: [
        { axis: "x", minimum: -1, maximum: 1 },
        { axis: "y", minimum: 0, maximum: 0 },
        { axis: "z", minimum: 0.2, maximum: 0.3 },
      ],
    } as unknown as IAutoMoviePhysicalJoint;
    assert.equal(freePlanPhysicalCoupledTargetsCoordinates(joint), 2);
  });

  test("counts no axis of a welded joint", () => {
    assert.equal(
      freePlanPhysicalCoupledTargetsCoordinates({ axes: [] } as unknown as IAutoMoviePhysicalJoint),
      0,
    );
  });
});
