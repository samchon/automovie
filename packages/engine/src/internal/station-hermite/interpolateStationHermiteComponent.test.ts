import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { interpolateStationHermiteComponent } from "./interpolateStationHermiteComponent";

describe("interpolateStationHermiteComponent", () => {
  test("sums the weighted values, slopes and present curvatures", () => {
    // Decimal weights expose each term: 1 + 30 + 9000 + 70000 + 500000.
    assert.equal(
      interpolateStationHermiteComponent(
        { value: [1, 2], slope: [3, 4] },
        { value: [5, 6], slope: [7, 8], curvature: [9, 10] },
        [1, 10, 100, 1000, 10000, 100000],
        0,
      ),
      579031,
    );
  });

  test("reads the lower curvature when present", () => {
    assert.equal(
      interpolateStationHermiteComponent(
        { value: [0], slope: [0], curvature: [2] },
        { value: [0], slope: [0] },
        [0, 0, 3, 5, 0, 0],
        0,
      ),
      6,
    );
  });
});
