import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { inverse, multiply, prepareAxisAngle } from "../rotation/quaternion";
import { FORWARD } from "./airborne-takeoff-angles-data/FORWARD";
import { LATERAL } from "./airborne-takeoff-angles-data/LATERAL";
import { LONGITUDINAL } from "./airborne-takeoff-angles-data/LONGITUDINAL";
import { prepareAirborneTakeoffAngles } from "./prepareAirborneTakeoffAngles";

const SOMERSAULT = prepareAxisAngle(LATERAL);
const TILT = prepareAxisAngle(FORWARD);
const TWIST = prepareAxisAngle(LONGITUDINAL);

describe("prepareAirborneTakeoffAngles", (): void => {
  test("recovers somersault, tilt, and twist radians from Rx(phi) Rz(theta) Ry(psi) relative to reference", (): void => {
    const reference = multiply(SOMERSAULT(15), TWIST(-25));
    const read = prepareAirborneTakeoffAngles(inverse(reference));

    const phiDeg = 40;
    const thetaDeg = -20;
    const psiDeg = 65;
    const relative = multiply(multiply(SOMERSAULT(phiDeg), TILT(thetaDeg)), TWIST(psiDeg));
    const angles = read(multiply(reference, relative));

    const deg = Math.PI / 180;
    assert.ok(Math.abs(angles.somersault - phiDeg * deg) <= 1e-12, `somersault ${angles.somersault}`);
    assert.ok(Math.abs(angles.tilt - thetaDeg * deg) <= 1e-12, `tilt ${angles.tilt}`);
    assert.ok(Math.abs(angles.twist - psiDeg * deg) <= 1e-12, `twist ${angles.twist}`);
  });
});
