import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { aboutEquinePitch } from "./aboutEquinePitch";

describe("aboutEquinePitch", (): void => {
  test("moves nothing at zero pitch", (): void => {
    const tilt = aboutEquinePitch({ y: 1.2, z: -0.4 }, 0);
    assert.equal(tilt.y, 0);
    assert.equal(tilt.z, 0);
    assert.equal(tilt.pitch, 0);
  });

  test("keeps the pivot fixed under the pitch it shifts by", (): void => {
    const pivot = { y: 1.1, z: 0.35 };
    const angle = 0.3;
    const tilt = aboutEquinePitch(pivot, angle);
    // The pivot, turned by the pitch in the side view and then shifted, lands on itself.
    const y = pivot.y * Math.cos(angle) + pivot.z * Math.sin(angle) + tilt.y;
    const z = -pivot.y * Math.sin(angle) + pivot.z * Math.cos(angle) + tilt.z;
    assert.ok(nclose(y, pivot.y, 1e-12));
    assert.ok(nclose(z, pivot.z, 1e-12));
    assert.equal(tilt.pitch, angle);
  });

  test("swings the origin about a pivot on the z axis by a quarter turn", (): void => {
    const tilt = aboutEquinePitch({ y: 0, z: 1 }, Math.PI / 2);
    assert.ok(nclose(tilt.y, -1, 1e-12));
    assert.ok(nclose(tilt.z, 1, 1e-12));
  });
});
