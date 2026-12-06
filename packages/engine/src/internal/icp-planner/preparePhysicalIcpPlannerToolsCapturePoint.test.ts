import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalIcpPlannerToolsCapturePoint } from "./preparePhysicalIcpPlannerToolsCapturePoint";

describe("preparePhysicalIcpPlannerToolsCapturePoint", () => {
  const omega: number = Math.log(2);
  const pivot = { x: 1, z: 1 };
  const at = preparePhysicalIcpPlannerToolsCapturePoint(omega, { x: 2, z: 3 }, pivot);

  test("starts at the initial point", () => {
    const s = at(0);
    assert.deepEqual(s.position, { x: 2, z: 3 });
  });

  test("doubles its offset from the pivot every second when omega is ln 2", () => {
    // xi(t) = p + e^(omega t) (xi0 - p) with e^(ln 2) = 2.
    const s = at(1);
    assert.ok(Math.abs(s.position.x - 3) < 1e-12);
    assert.ok(Math.abs(s.position.z - 5) < 1e-12);
  });

  test("keeps the capture point dynamics xi' = omega (xi - p)", () => {
    for (const t of [0, 0.3, 1.7]) {
      const s = at(t);
      assert.ok(Math.abs(s.velocity.x - omega * (s.position.x - pivot.x)) < 1e-12);
      assert.ok(Math.abs(s.velocity.z - omega * (s.position.z - pivot.z)) < 1e-12);
    }
  });

  test("stays still on its pivot", () => {
    const still = preparePhysicalIcpPlannerToolsCapturePoint(3, pivot, pivot);
    assert.deepEqual(still(5), { position: pivot, velocity: { x: 0, z: 0 } });
  });
});
