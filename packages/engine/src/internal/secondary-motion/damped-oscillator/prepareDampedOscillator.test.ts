import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import type { IState } from "./IState";
import { prepareDampedOscillator } from "./prepareDampedOscillator";

describe("prepareDampedOscillator", () => {
  const v = (x: number, y: number = 0, z: number = 0): IAutoMovieVector3 => ({ x, y, z });

  test("solves x'' + 2ζωx' + ω²x = α + βt in every damping regime", () => {
    const omega: number = 2;
    const h: number = 1e-5;
    for (const zeta of [0, 0.3, 1, 4]) {
      const alpha: IAutoMovieVector3 = v(1, -2, 0.5);
      const beta: IAutoMovieVector3 = v(0.25, 0, -1);
      const read = prepareDampedOscillator(omega, zeta)(
        { value: v(0.3, 0.1, -0.2), rate: v(-1, 0.5, 2) },
        alpha,
        beta,
      );
      // The particular and homogeneous parts sum back to the start up to rounding.
      const start: IState = read(0);
      for (const [axis, value] of [["x", 0.3], ["y", 0.1], ["z", -0.2]] as const)
        assert.ok(nclose(start.value[axis], value, 4 * Number.EPSILON), `${zeta} ${axis}`);
      for (const t of [0.2, 1.3]) {
        const now: IState = read(t);
        const ahead: IState = read(t + h);
        const behind: IState = read(t - h);
        for (const axis of ["x", "y", "z"] as const) {
          const velocity: number = (ahead.value[axis] - behind.value[axis]) / (2 * h);
          const acceleration: number = (ahead.rate[axis] - behind.rate[axis]) / (2 * h);
          assert.ok(nclose(velocity, now.rate[axis], 1e-7), `${zeta} ${t} ${axis}`);
          const residual: number =
            acceleration +
            2 * zeta * omega * now.rate[axis] +
            omega * omega * now.value[axis] -
            (alpha[axis] + beta[axis] * t);
          assert.ok(nclose(residual, 0, 1e-6), `${zeta} ${t} ${axis}`);
        }
      }
    }
  });

  test("releases from rest into e^−ζωt (cos ω_d t + ζω/ω_d sin ω_d t)", () => {
    const omega: number = 4;
    const zeta: number = 0.25;
    const damped: number = omega * Math.sqrt(1 - zeta * zeta);
    const read = prepareDampedOscillator(omega, zeta)({ value: v(1), rate: v(0) }, v(0), v(0));
    const t: number = 0.7;
    const want: number =
      Math.exp(-zeta * omega * t) * (Math.cos(damped * t) + ((zeta * omega) / damped) * Math.sin(damped * t));
    assert.ok(nclose(read(t).value.x, want, 1e-15));
  });

  test("settles at α/ω² under a constant drive", () => {
    const read = prepareDampedOscillator(3, 0.7)({ value: v(0), rate: v(0) }, v(18), v(0));
    assert.ok(nclose(read(40).value.x, 2, 1e-12));
    assert.ok(nclose(read(40).rate.x, 0, 1e-12));
  });
});
