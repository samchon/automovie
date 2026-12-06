import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { pipeFrontLongGunLock } from "./pipeFrontLongGunLock";

test("seats the front pipe 100 mm behind the muzzle", (): void => {
  for (const length of [0.9, 1.15, 1.5]) assert.ok(Math.abs(length - pipeFrontLongGunLock({ length }) - 0.1) <= 1e-15, `${length}`);
});

test("follows the gun's length alone", (): void => {
  assert.equal(pipeFrontLongGunLock({ length: 1.2, barrel: 0.6 }), pipeFrontLongGunLock({ length: 1.2, barrel: 0.8 }));
  assert.ok(Math.abs(pipeFrontLongGunLock({ length: 1.4 }) - pipeFrontLongGunLock({ length: 1.1 }) - 0.3) <= 1e-15);
});
