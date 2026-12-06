import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { aboutEquinePitch } from "./aboutEquinePitch";
import { shiftEquinePitch } from "./shiftEquinePitch";

describe("shiftEquinePitch", (): void => {
  const pivot = { y: 1.05, z: 0.6 };
  const tilt = aboutEquinePitch(pivot, -0.12);

  test("leaves the pivot where it was", (): void => {
    assert.ok(nclose(shiftEquinePitch(tilt, pivot), 0, 1e-12));
  });

  test("gives a point's forward displacement under the tilt", (): void => {
    const point = { y: 0.2, z: -0.9 };
    const s: number = Math.sin(tilt.pitch);
    const c: number = Math.cos(tilt.pitch);
    const turned: number = -point.y * s + point.z * c + tilt.z;
    assert.ok(nclose(shiftEquinePitch(tilt, point), turned - point.z, 1e-12));
  });

  test("moves nothing without a tilt", (): void => {
    assert.equal(shiftEquinePitch(aboutEquinePitch(pivot, 0), { y: 3, z: -2 }), 0);
  });
});
