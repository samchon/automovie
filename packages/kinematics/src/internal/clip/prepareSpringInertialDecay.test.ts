import { nclose, qclose, vclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { clampInertialDuration } from "./clampInertialDuration";
import { decaySpringDamperExact } from "./decaySpringDamperExact";
import { evaluateOvershootFreeInertialValue } from "./evaluateOvershootFreeInertialValue";
import { prepareSpringInertialRotation } from "./prepareSpringInertialRotation";
import { prepareSpringInertialTransform } from "./prepareSpringInertialTransform";
import { prepareSpringInertialValue } from "./prepareSpringInertialValue";

describe("stateless closed-form inertialization (CS-16 #14b)", () => {
  test("decaySpringDamperExact matches analytical derivatives, boundary values, and seek invariance", () => {
    const x0 = 0.42;
    const v0 = -1.15;
    const halfLife = 0.12;
    const atZero = decaySpringDamperExact(x0, v0, halfLife, 0);
    assert.ok(nclose(atZero.offset, x0, 1e-15));
    assert.ok(nclose(atZero.velocity, v0, 1e-15));

    // Exact central finite-difference verification of velocity and acceleration.
    const h = 1e-6;
    for (const dt of [0.02, 0.08, 0.25, 0.6]) {
      const s = decaySpringDamperExact(x0, v0, halfLife, dt);
      const lo = decaySpringDamperExact(x0, v0, halfLife, dt - h);
      const hi = decaySpringDamperExact(x0, v0, halfLife, dt + h);
      const fdV = (hi.offset - lo.offset) / (2 * h);
      const fdA = (hi.velocity - lo.velocity) / (2 * h);
      assert.ok(Math.abs(s.velocity - fdV) < 1e-8, `dt=${dt}: v=${s.velocity} fd=${fdV}`);
      assert.ok(Math.abs(s.acceleration - fdA) < 1e-6, `dt=${dt}: a=${s.acceleration} fd=${fdA}`);
    }

    // Stateless seek invariance: order of evaluation never affects output.
    const sampler = prepareSpringInertialValue(x0, v0, halfLife);
    const ref = sampler(0.17);
    assert.equal(sampler(0.95), decaySpringDamperExact(x0, v0, halfLife, 0.95).offset);
    assert.equal(sampler(0.01), decaySpringDamperExact(x0, v0, halfLife, 0.01).offset);
    assert.equal(sampler(0.17), ref);
    assert.equal(sampler(-0.5), x0);

    // Asymptotic decay toward zero.
    const far = decaySpringDamperExact(x0, v0, halfLife, 20 * halfLife);
    assert.ok(Math.abs(far.offset) < 1e-10);
    assert.ok(Math.abs(far.velocity) < 1e-9);
  });

  test("evaluateOvershootFreeInertialValue prevents zero-crossing overshoot and settles with C2 continuity", () => {
    const x0 = 1.0;
    const v0 = -12.0;
    const requested = 0.8;
    const clamped = clampInertialDuration(x0, v0, requested);
    assert.ok(nclose(clamped, 5 / 12, 1e-15));

    const start = evaluateOvershootFreeInertialValue(x0, v0, requested, 0);
    assert.ok(nclose(start.offset, x0, 1e-14));
    assert.ok(nclose(start.velocity, v0, 1e-13));

    const h = 1e-6;
    for (let i = 0; i <= 100; ++i) {
      const t = (clamped * i) / 100;
      const sample = evaluateOvershootFreeInertialValue(x0, v0, requested, t);
      assert.ok(sample.offset >= -1e-14, `overshoot at t=${t}: ${sample.offset}`);
      if (i > 0 && i < 100) {
        const lo = evaluateOvershootFreeInertialValue(x0, v0, requested, t - h);
        const hi = evaluateOvershootFreeInertialValue(x0, v0, requested, t + h);
        assert.ok(Math.abs(sample.velocity - (hi.offset - lo.offset) / (2 * h)) < 1e-7);
        assert.ok(Math.abs(sample.acceleration - (hi.velocity - lo.velocity) / (2 * h)) < 1e-5);
      }
    }

    const settled = evaluateOvershootFreeInertialValue(x0, v0, requested, clamped);
    assert.deepEqual(settled, { offset: 0, velocity: 0, acceleration: 0 });
  });

  test("prepareSpringInertialTransform and Rotation preserve cut continuity and converge to the live target", () => {
    const step = 1 / 60;
    const halfLife = 0.08;
    const rotY = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
    const sourceBefore: IAutoMovieTransform = {
      translation: { x: 0.9, y: 0.2, z: -0.1 },
      rotation: rotY(38),
      scale: { x: 1, y: 1, z: 1 },
    };
    const sourceCut: IAutoMovieTransform = {
      translation: { x: 1.0, y: 0.2, z: -0.1 },
      rotation: rotY(40),
      scale: { x: 1, y: 1, z: 1 },
    };
    const targetCut: IAutoMovieTransform = {
      translation: { x: 0.0, y: 0.0, z: 0.0 },
      rotation: rotY(10),
      scale: { x: 1, y: 1, z: 1 },
    };
    const targetAfter: IAutoMovieTransform = {
      translation: { x: 0.0, y: 0.0, z: 0.05 },
      rotation: rotY(12),
      scale: { x: 1, y: 1, z: 1 },
    };

    const transformCarry = prepareSpringInertialTransform(
      [sourceBefore, sourceCut],
      [targetCut, targetAfter],
      step,
      halfLife,
    );
    const atCut = transformCarry(0, targetCut);
    assert.ok(vclose(atCut.translation, sourceCut.translation, 1e-12));
    assert.ok(qclose(atCut.rotation, sourceCut.rotation, 1e-12));

    const liveLater: IAutoMovieTransform = {
      translation: { x: 0.3, y: -0.2, z: 1.4 },
      rotation: rotY(75),
      scale: { x: 2, y: 2, z: 2 },
    };
    const converged = transformCarry(2.0, liveLater);
    assert.ok(vclose(converged.translation, liveLater.translation, 1e-6));
    assert.ok(qclose(converged.rotation, liveLater.rotation, 1e-6));
    assert.deepEqual(converged.scale, liveLater.scale);

    // Rotation helper agrees with transform rotation and handles zero offset cleanly.
    const rotCarry = prepareSpringInertialRotation(
      [sourceBefore.rotation, sourceCut.rotation],
      [targetCut.rotation, targetAfter.rotation],
      step,
      halfLife,
    );
    assert.ok(qclose(rotCarry(0.05, liveLater.rotation), transformCarry(0.05, liveLater).rotation, 1e-15));
    const noopRot = prepareSpringInertialRotation(
      [Q.identity(), Q.identity()],
      [Q.identity(), Q.identity()],
      step,
      halfLife,
    );
    assert.ok(qclose(noopRot(0.1, liveLater.rotation), liveLater.rotation, 1e-15));
  });
});
