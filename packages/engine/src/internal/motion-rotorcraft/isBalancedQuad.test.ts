import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isBalancedQuad } from "./isBalancedQuad";

const rotor = (
  x: number,
  z: number,
  spin: "clockwise" | "counterclockwise",
  thrust: number = 0.01,
  moment: number = 0.001,
) => ({
  position: { x, y: 0, z },
  spin,
  thrust,
  moment,
  speed: 400,
});

describe("isBalancedQuad", (): void => {
  test("admits four matched rotors on two non-collinear centred opposite-spin arms", (): void => {
    assert.equal(
      isBalancedQuad([
        rotor(0.2, 0.2, "clockwise"),
        rotor(-0.2, -0.2, "clockwise"),
        rotor(0.2, -0.2, "counterclockwise"),
        rotor(-0.2, 0.2, "counterclockwise"),
      ]),
      true,
    );
  });

  test("rejects wrong rotor counts, mismatched coefficients, uncentred arms, and collinear arms", (): void => {
    assert.equal(isBalancedQuad([rotor(0.2, 0.2, "clockwise")]), false);
    assert.equal(
      isBalancedQuad([
        rotor(0.2, 0.2, "clockwise", 0.01),
        rotor(-0.2, -0.2, "clockwise", 0.02),
        rotor(0.2, -0.2, "counterclockwise", 0.01),
        rotor(-0.2, 0.2, "counterclockwise", 0.01),
      ]),
      false,
    );
    assert.equal(
      isBalancedQuad([
        rotor(0.2, 0.2, "clockwise"),
        rotor(-0.1, -0.2, "clockwise"),
        rotor(0.2, -0.2, "counterclockwise"),
        rotor(-0.2, 0.2, "counterclockwise"),
      ]),
      false,
    );
    // Collinear arms along x = z cannot control roll independently of pitch.
    assert.equal(
      isBalancedQuad([
        rotor(0.2, 0.2, "clockwise"),
        rotor(-0.2, -0.2, "clockwise"),
        rotor(0.4, 0.4, "counterclockwise"),
        rotor(-0.4, -0.4, "counterclockwise"),
      ]),
      false,
    );
  });
});
