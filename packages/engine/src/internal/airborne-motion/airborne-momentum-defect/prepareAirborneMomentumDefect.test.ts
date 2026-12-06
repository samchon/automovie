import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareAirborneOwnedInstant } from "../prepareAirborneOwnedInstant";
import { prepareAxisAngle } from "../../rotation/quaternion";
import { prepareAirborneMomentumDefect } from "./prepareAirborneMomentumDefect";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

describe("prepareAirborneMomentumDefect", (): void => {
  const ownedInstant = prepareAirborneOwnedInstant(
    [
      [2, 0, 0],
      [0, 4, 0],
      [0, 0, 6],
    ],
    { x: 0, y: 1, z: 0 },
  );

  test("measures normalized world angular-momentum defect across both factored and principal-axis histories", (): void => {
    // At yaw +90° about +Y, body (I * omega + h) with omega = (0, 2, 0) is (0, 4*2 + 1, 0) = (0, 9, 0),
    // which stays (0, 9, 0) in world coordinates. With target = (0, 10, 0) and relative=0, absolute=0.5:
    // physical error = 1 kg m^2/s -> normalized defect = 1 / 0.5 = 2!
    const yaw90 = prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
    const factoredDefect = prepareAirborneMomentumDefect(
      () => ownedInstant,
      { x: 0, y: 10, z: 0 },
      { relative: 0, absolute: 0.5 },
    );
    assert.ok(Math.abs(factoredDefect(0, yaw90, { x: 0, y: 2, z: 0 }) - 2) <= 1e-12);
    assert.equal(factoredDefect(0, yaw90, { x: 0, y: 2.25, z: 0 }), 0);

    // Foreign instant without factor exercises the principal-axis branch and yields the same defect!
    const principalDefect = prepareAirborneMomentumDefect(
      () => ({
        inertia: { moments: { x: 2, y: 4, z: 6 }, rotation: IDENTITY },
        relative: { x: 0, y: 1, z: 0 },
      }),
      { x: 0, y: 10, z: 0 },
      { relative: 0, absolute: 0.5 },
    );
    assert.ok(Math.abs(principalDefect(0, yaw90, { x: 0, y: 2, z: 0 }) - 2) <= 1e-12);
  });

  test("refuses nonpositive error budgets and nonpositive principal moments", (): void => {
    assert.throws(
      (): unknown =>
        prepareAirborneMomentumDefect(
          () => ownedInstant,
          { x: 0, y: 1, z: 0 },
          { relative: 0, absolute: 0 },
        ),
      /nonnegative, nonzero physical error budget/,
    );
    const badMoments = prepareAirborneMomentumDefect(
      () => ({
        inertia: { moments: { x: 0, y: 4, z: 6 }, rotation: IDENTITY },
        relative: { x: 0, y: 0, z: 0 },
      }),
      { x: 0, y: 1, z: 0 },
      { relative: 0.1, absolute: 0.1 },
    );
    assert.throws((): unknown => badMoments(0, IDENTITY, { x: 0, y: 0, z: 0 }), /positive principal moments/);
  });
});
