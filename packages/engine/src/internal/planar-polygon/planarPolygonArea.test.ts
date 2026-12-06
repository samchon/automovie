import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { planarPolygonArea } from "./planarPolygonArea";

describe("planarPolygonArea", () => {
  test("measures a trapezoid by the shoelace formula", () => {
    // Bases 4 and 2, height 1: (4 + 2) / 2.
    const trapezoid = [{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 3, y: 1 }, { x: 4, y: 0 }];
    assert.equal(planarPolygonArea(trapezoid), 3);
    assert.equal(planarPolygonArea([...trapezoid].reverse()), 3);
  });

  test("is zero below three vertices", () => {
    assert.equal(planarPolygonArea([]), 0);
    assert.equal(planarPolygonArea([{ x: 1, y: 1 }]), 0);
    assert.equal(planarPolygonArea([{ x: 0, y: 0 }, { x: 3, y: 4 }]), 0);
  });
});
