import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHeadingDifference } from "./prepareHeadingDifference";

function yaw(degrees: number) {
  const half: number = (degrees * Math.PI) / 360;
  return { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) };
}
function at(x: number, z: number, degrees: number) {
  return { position: { x, y: 0, z }, rotation: yaw(degrees) };
}

describe("prepareHeadingDifference", () => {
  test("a zero weight turns nothing in either mode", () => {
    assert.equal(prepareHeadingDifference("match", 0)(at(0, 0, 0), at(0, 0, 90)), 0);
    assert.equal(prepareHeadingDifference("face", 0)(at(0, 0, 0), at(5, 0, 0)), 0);
  });
  test("match turns by the wrapped heading difference times the weight", () => {
    const match = prepareHeadingDifference("match", 0.5);
    assert.ok(Math.abs(match(at(0, 0, 10), at(9, 9, 70)) - 30) < 1e-12);
    assert.ok(Math.abs(match(at(0, 0, 170), at(0, 0, -170)) - 10) < 1e-12);
  });
  test("face turns from the landing heading toward the target position", () => {
    const face = prepareHeadingDifference("face", 1);
    assert.ok(Math.abs(face(at(0, 0, 0), at(4, 0, -20)) - 90) < 1e-12);
    assert.ok(Math.abs(face(at(1, 1, 45), at(1, 3, 99)) + 45) < 1e-12);
  });
  test("face keeps the landing heading when the target shares its vertical", () => {
    assert.equal(prepareHeadingDifference("face", 1)(at(2, 2, 30), at(2, 2, 90)), 0);
  });
});
