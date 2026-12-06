import type { IAutoMovieSectionPlane } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sectionPlaneDistance } from "./sectionPlaneDistance";

describe("sectionPlaneDistance", (): void => {
  const plane: IAutoMovieSectionPlane = {
    point: { x: 0, y: 1, z: 0 },
    normal: { x: 0, y: 2, z: 0 },
  };

  test("measures the signed distance along the unit normal", (): void => {
    assert.deepEqual(
      [
        sectionPlaneDistance(plane, { x: 3, y: 4, z: 5 }),
        sectionPlaneDistance(plane, { x: 0, y: -1, z: 7 }),
        sectionPlaneDistance(plane, { x: 9, y: 1, z: 9 }),
      ],
      [3, -2, 0],
    );
  });

  test("divides an oblique normal by its length", (): void => {
    // n = (3, 4, 0), |n| = 5; (2, 1, 0) - origin dotted with n is 10, so 2.
    assert.equal(
      sectionPlaneDistance(
        { point: { x: 0, y: 0, z: 0 }, normal: { x: 3, y: 4, z: 0 } },
        { x: 2, y: 1, z: 0 },
      ),
      2,
    );
  });

  test("refuses a zero normal", (): void => {
    assert.throws(
      (): number =>
        sectionPlaneDistance(
          { point: plane.point, normal: { x: 0, y: 0, z: 0 } },
          plane.point,
        ),
      RangeError,
    );
  });
});
