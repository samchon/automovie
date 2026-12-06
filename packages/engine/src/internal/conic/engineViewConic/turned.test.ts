import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { turned } from "./turned";

const E: number = Math.SQRT2 - 1;

test("splits the circle quarter at the polar angle share pi / 2", (): void => {
  // On a circle the tangent turn and the polar angle advance together, so the turn is twice the angle.
  for (const share of [0.125, 0.25, 0.5, 0.75]) {
    const t: number = turned(1, 1, E, share);
    const s: number = 1 - t;
    const w: number = Math.SQRT1_2;
    const angle: number = Math.atan2(2 * w * t * s + t * t, s * s + 2 * w * t * s);
    assert.ok(Math.abs(angle - (share * Math.PI) / 2) < 1e-14, `${share}`);
  }
  assert.ok(Math.abs(turned(1, 1, E, 0.5) - 0.5) < 1e-15);
});

test("depends only on the extent ratio", (): void => {
  assert.equal(turned(3, 6, 0.3, 0.4), turned(1, 2, 0.3, 0.4));
  assert.equal(turned(5, 5, 0.6, 0.2), turned(1, 1, 0.6, 0.2));
});
