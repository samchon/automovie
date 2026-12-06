import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { down } from "./down";

const close = (actual: number, expected: number): void =>
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} vs ${expected}`);

describe("down", (): void => {
  test("reads the drop's angle below the level by its sine", (): void => {
    // sin 30° = 1/2 and sin 90° = 1.
    close(down(0.1, 0.2), 30);
    close(down(0.2, 0.2), 90);
    assert.equal(down(0, 0.2), 0);
    close(down(-0.1, 0.2), -30);
  });

  test("stops at a vertical length when the drop exceeds it", (): void => {
    close(down(0.5, 0.2), 90);
    close(down(-0.5, 0.2), -90);
  });
});
