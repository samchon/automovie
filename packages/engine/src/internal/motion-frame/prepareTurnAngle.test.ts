import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareTurnAngle } from "./prepareTurnAngle";

describe("prepareTurnAngle", () => {
  test("holds the half angle's sine and cosine, as Godot's Quaternion(axis, angle)", () => {
    const quarter = prepareTurnAngle(90);
    assert.equal(quarter.degrees, 90);
    assert.ok(Math.abs(quarter.sine - Math.SQRT1_2) < 1e-15);
    assert.ok(Math.abs(quarter.cosine - Math.SQRT1_2) < 1e-15);
  });

  test("reads a half turn as sine 1 and a negative angle as a negative sine", () => {
    assert.equal(prepareTurnAngle(180).sine, 1);
    assert.ok(Math.abs(prepareTurnAngle(180).cosine) < 1e-15);
    assert.ok(Math.abs(prepareTurnAngle(-60).sine + 0.5) < 1e-15);
  });
});
