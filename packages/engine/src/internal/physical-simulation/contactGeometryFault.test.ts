import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { contactGeometryFault } from "./contactGeometryFault";

describe("contactGeometryFault", () => {
  const up = { x: 0, y: 1, z: 0 };

  test("accepts a unit normal, a touching separation and a compression", () => {
    assert.equal(contactGeometryFault(up, 0, 0), false);
    assert.equal(contactGeometryFault(up, -0.01, 0.002), false);
  });

  test("faults a non-unit normal, a gap or a negative compression", () => {
    assert.equal(contactGeometryFault({ x: 0, y: 2, z: 0 }, 0, 0), true);
    assert.equal(contactGeometryFault(up, 0.01, 0), true);
    assert.equal(contactGeometryFault(up, 0, -0.001), true);
  });
});
