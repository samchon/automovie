import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IEquinePitchTilt } from "./IEquinePitchTilt";
import { planEquinePitch } from "./planEquinePitch";
import { prepareAtEquinePitch } from "./prepareAtEquinePitch";

describe("prepareAtEquinePitch", (): void => {
  const plan = planEquinePitch({ y: 1.1, z: 0.2 }, 1, 1.3, 1.8, 2.2);
  const at: (t: number) => IEquinePitchTilt = prepareAtEquinePitch(plan);

  test("rests before the push and after the absorption", (): void => {
    for (const t of [0, 1, 2.2, 3]) assert.deepEqual(at(t), { y: 0, z: 0, pitch: 0 });
  });

  test("reaches the planned rise at takeoff and its negative at landing", (): void => {
    assert.ok(nclose(at(1.3).pitch, plan.rise, 1e-12));
    assert.ok(nclose(at(1.8).pitch, -plan.rise, 1e-12));
    assert.ok(nclose(at(1.55).pitch, 0, 1e-12));
  });

  test("moves continuously through takeoff and landing", (): void => {
    for (const t of [1, 1.3, 1.8, 2.2]) {
      const before: IEquinePitchTilt = at(t - 1e-7);
      const after: IEquinePitchTilt = at(t + 1e-7);
      assert.ok(nclose(before.y, after.y, 1e-5), `height at ${t}`);
      assert.ok(nclose(before.z, after.z, 1e-5), `reach at ${t}`);
      assert.ok(nclose(before.pitch, after.pitch, 1e-5), `pitch at ${t}`);
    }
  });
});
