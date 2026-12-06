import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../../../tooling/test-runner/src/support/numeric/qclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareSwingAngle } from "./prepareSwingAngle";

describe("prepareSwingAngle", () => {
  // A unit pendulum hanging from (0, 2, 0), released 30 degrees forward at 2 rad/s.
  const theta: number = Math.PI / 6;
  const speed: number = 2;
  const swing = {
    anchor: { x: 0, y: 2, z: 0 },
    hips: { x: 0, y: 1, z: 0 },
    direction: { x: 0, y: 0, z: 1 },
    releasePosition: { x: 0, y: 2 - Math.cos(theta), z: Math.sin(theta) },
    releaseVelocity: { x: 0, y: speed * Math.sin(theta), z: speed * Math.cos(theta) },
    timing: { release: 0.5 },
    trajectory: { half: 1, at: () => ({ x: 0, y: 1, z: 0 }), velocity: () => ({ x: 0, y: 0, z: 0 }) },
  } as unknown as Parameters<typeof prepareSwingAngle>[0];
  const rotation = { x: 0, y: Math.sin(Math.PI / 8), z: 0, w: Math.cos(Math.PI / 8) };
  // (offset × velocity)·(-X) = speed · radius², so the axis is -X.
  const fitted = prepareSwingAngle(swing, { x: -1, y: 0, z: 0 }, rotation, 0.5, 1, 1.8);

  test("fits one Hermite span from rest at the hanging angle to the release angle and rate", () => {
    assert.deepEqual(fitted.angle.times, [0.5, 1]);
    const [a, rate, quadratic, cubic] = fitted.angle.coefficients as number[];
    const w: number = 0.5;
    assert.equal(a, 0);
    assert.equal(rate, 0);
    assert.ok(nclose(quadratic! * w * w + cubic! * w ** 3, theta, 1e-12));
    assert.ok(nclose(2 * quadratic! * w + 3 * cubic! * w * w, speed, 1e-12));
  });

  test("starts the rotation span at the given rotation and scales the angle's polynomial by the local axis", () => {
    const origin = fitted.rotation.origins!;
    assert.ok(qclose({ x: origin[0]!, y: origin[1]!, z: origin[2]!, w: origin[3]! }, rotation, 1e-12));
    assert.equal(fitted.rotation.width, 4);
    assert.equal(fitted.rotation.coefficients.length, 12);
  });
});
