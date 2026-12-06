import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { declareConstantAirborneFactor } from "./constant-airborne-factor/declareConstantAirborneFactor";
import { prepareAirborneOwnedInstant } from "./prepareAirborneOwnedInstant";
import { solveAirborneInvariant } from "./solveAirborneInvariant";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

describe("solveAirborneInvariant", (): void => {
  const anisotropicMatrix = [
    [2, 0, 0],
    [0, 4, 0],
    [0, 0, 8],
  ];
  const anisotropicInstant = prepareAirborneOwnedInstant(anisotropicMatrix, { x: 0, y: 0, z: 0 });
  const anisotropicHistory = declareConstantAirborneFactor(
    () => anisotropicInstant,
    anisotropicInstant.factor!,
    { start: 0, end: 2 },
  );

  test("solves principal-axis torque-free rotation and stationary sensitivity tangents in closed form", (): void => {
    // Momentum (0, 4*pi, 0) lies on principal axis Y (moment 4) -> omega = (0, pi, 0) rad/s!
    const principalFlight = solveAirborneInvariant({
      history: anisotropicHistory,
      start: 0,
      end: 1,
      q0: IDENTITY,
      momentum: { x: 0, y: 4 * Math.PI, z: 0 },
    });
    assert.ok(principalFlight !== undefined);
    const qHalf = principalFlight.orientation(0.5);
    assert.ok(Math.abs(qHalf.y - Math.SQRT1_2) <= 1e-15 && Math.abs(qHalf.w - Math.SQRT1_2) <= 1e-15);

    // Zero nominal momentum solves arbitrary variation directions eta = (t - t0) I^-1 R0^T dL and admits momentumTolerance!
    const stationary = solveAirborneInvariant({
      history: anisotropicHistory,
      start: 0,
      end: 2,
      q0: IDENTITY,
      momentum: { x: 0, y: 0, z: 0 },
      tolerance: { relative: 1e-6, absolute: 1e-6 },
      momentumTolerance: { relative: 1e-6, absolute: 1e-6 },
      variations: [{ x: 6, y: 8, z: 16 }],
    });
    assert.ok(stationary !== undefined);
    // I^-1 (6, 8, 16) = (3, 2, 2); at t = 1.5 s, variation = 1.5 * (3, 2, 2) = (4.5, 3, 3).
    assert.deepEqual(stationary.variations(1.5), [{ x: 4.5, y: 3, z: 3 }]);
  });

  test("declines off-principal anisotropic momentum, rotating variations, and sampled histories", (): void => {
    // Off-principal momentum (1, 1, 0) on diag(2, 4, 8) precesses (Euler's equations), so it cannot use constant-rate flight!
    assert.equal(
      solveAirborneInvariant({
        history: anisotropicHistory,
        start: 0,
        end: 1,
        q0: IDENTITY,
        momentum: { x: 1, y: 1, z: 0 },
      }),
      undefined,
    );
    // Rotating flights with requested variations defer to the numerical integrator.
    assert.equal(
      solveAirborneInvariant({
        history: anisotropicHistory,
        start: 0,
        end: 1,
        q0: IDENTITY,
        momentum: { x: 0, y: 4, z: 0 },
        variations: [{ x: 1, y: 0, z: 0 } as IAutoMovieVector3],
      }),
      undefined,
    );
    // Ordinary sampled history without declared constant factor declines.
    assert.equal(
      solveAirborneInvariant({
        history: () => anisotropicInstant,
        start: 0,
        end: 1,
        q0: IDENTITY,
        momentum: { x: 0, y: 0, z: 0 },
      }),
      undefined,
    );
  });
});
