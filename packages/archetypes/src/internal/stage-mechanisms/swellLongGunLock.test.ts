import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { swellLongGunLock } from "./swellLongGunLock";

test("holds a musket at its tail pipe, the first of four spaced evenly from the breech to the front pipe", (): void => {
  // A 1.5 m gun with a 1.1 m barrel: the breech 0.4 m from the butt, the front pipe 0.1 m behind the muzzle.
  const breech: number = 0.4;
  const front: number = 1.4;
  assert.ok(Math.abs(swellLongGunLock({ length: 1.5, barrel: 1.1 }) - (breech + (front - breech) / 4)) <= 1e-12);
});
