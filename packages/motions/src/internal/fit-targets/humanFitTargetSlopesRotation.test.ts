import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFitTargetSlopesRotation } from "./humanFitTargetSlopesRotation";

function close(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): boolean {
  return Math.abs(a.x - b.x) <= 1e-12 && Math.abs(a.y - b.y) <= 1e-12 && Math.abs(a.z - b.z) <= 1e-12;
}

const twist = (x: number, y: number, z: number) => ({
  linear: { x: 0, y: 0, z: 0 },
  angular: { x, y, z },
});

// Sola, Deray and Atchuthan (2018, eq. 145): Jr^-1(e) = I + [e]/2 +
// (1/|e|^2 - (1 + cos|e|)/(2|e| sin|e|)) [e]^2.
describe("humanFitTargetSlopesRotation", () => {
  test("passes the angular velocities through at no error", () => {
    const out = humanFitTargetSlopesRotation({ x: 0, y: 0, z: 0 }, [twist(1, 2, 3)]);
    assert.ok(close(out[0]!, { x: 1, y: 2, z: 3 }));
  });

  test("keeps a velocity along the error's axis", () => {
    const out = humanFitTargetSlopesRotation({ x: 0, y: 0, z: 1 }, [twist(0, 0, 2)]);
    assert.ok(close(out[0]!, { x: 0, y: 0, z: 2 }));
  });

  test("applies the inverse right Jacobian to a transverse velocity", () => {
    const a: number = 1;
    const k: number = 1 / (a * a) - (1 + Math.cos(a)) / (2 * a * Math.sin(a));
    // e = (0, 0, a), w = (1, 0, 0): [e]w = (0, a, 0), [e]^2 w = (-a^2, 0, 0).
    const out = humanFitTargetSlopesRotation({ x: 0, y: 0, z: a }, [twist(1, 0, 0)]);
    assert.ok(close(out[0]!, { x: 1 - k * a * a, y: a / 2, z: 0 }));
  });

  test("gives no slope without variables", () => {
    assert.deepEqual(humanFitTargetSlopesRotation({ x: 1, y: 0, z: 0 }, []), []);
  });
});
