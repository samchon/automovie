import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareFallArc } from "./prepareFallArc";

describe("prepareFallArc", () => {
  test("measures the front's arc about the nape in the y-z plane", () => {
    // The front sits 3 m below and 4 m ahead of the nape, ignoring x: radius 5 m.
    const arc: (degrees: number) => number = prepareFallArc(
      { x: 9, y: -3, z: 4 },
      { x: -9, y: 0, z: 0 },
    );
    assert.equal(arc(0), 0);
    assert.equal(arc(180), (5 * 180 * Math.PI) / 180);
    assert.equal(arc(-30), (5 * -30 * Math.PI) / 180);
  });
});
