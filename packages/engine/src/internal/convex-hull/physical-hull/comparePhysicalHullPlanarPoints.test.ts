import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { comparePhysicalHullPlanarPoints } from "./comparePhysicalHullPlanarPoints";

describe("comparePhysicalHullPlanarPoints", () => {
  test("orders by x, then by y", () => {
    assert.equal(comparePhysicalHullPlanarPoints({ index: 0, x: 1, y: 5 }, { index: 1, x: 2, y: 0 }), -1);
    assert.equal(comparePhysicalHullPlanarPoints({ index: 0, x: 2, y: 3 }, { index: 1, x: 2, y: 1 }), 2);
    assert.equal(comparePhysicalHullPlanarPoints({ index: 0, x: 2, y: 1 }, { index: 1, x: 2, y: 1 }), 0);
  });
});
