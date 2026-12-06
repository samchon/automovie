import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { deadFade } from "./deadFade";

describe("deadFade", () => {
  test("follows the smoothstep 3u^2 - 2u^3 with point symmetry about one half", () => {
    for (const [u, expected] of [
      [0, 0],
      [0.25, 0.15625],
      [0.5, 0.5],
      [0.75, 0.84375],
      [1, 1],
    ] as const)
      assert.equal(deadFade(u), expected, `at ${u}`);
    for (const u of [0.1, 0.3, 0.45])
      assert.ok(Math.abs(deadFade(1 - u) - (1 - deadFade(u))) <= 1e-15);
  });
});
