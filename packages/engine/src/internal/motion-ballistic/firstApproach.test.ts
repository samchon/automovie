import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { firstApproach } from "./firstApproach";

describe("firstApproach", (): void => {
  test("finds the falling crossing of a ball dropped onto a plane", (): void => {
    // h(t) = 5 - 4.9 t^2 + 0 t: crosses zero falling at sqrt(5 / 4.9).
    const t: number = firstApproach(-4.9, 0, 5, 10);
    assert.ok(Math.abs(t - Math.sqrt(5 / 4.9)) <= 1e-14);
  });

  test("skips the rising crossing of a ball thrown up from below the plane", (): void => {
    // h(t) = -1 + 6 t - 4.9 t^2: rises through zero first, then falls through it.
    const [rising, falling] = [(6 - Math.sqrt(36 - 19.6)) / 9.8, (6 + Math.sqrt(36 - 19.6)) / 9.8];
    const t: number = firstApproach(-4.9, 6, -1, 10);
    assert.ok(rising < t);
    assert.ok(Math.abs(t - falling) <= 1e-12);
  });

  test("is Infinity past the span, at the start instant and at a grazing touch", (): void => {
    assert.equal(firstApproach(-4.9, 0, 5, 0.5), Infinity);
    // A root at t = 0 itself is not an approach.
    assert.equal(firstApproach(-4.9, -1, 0, 10), Infinity);
    // A double root grazes the plane without falling through it.
    assert.equal(firstApproach(-1, 2, -1, 10), Infinity);
  });
});
