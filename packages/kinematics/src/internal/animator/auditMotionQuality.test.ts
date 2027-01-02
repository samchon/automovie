import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { auditMotionQuality } from "./auditMotionQuality";

const IDENTITY_ROT: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function axisAngleQuat(axis: IAutoMovieVector3, rad: number): IAutoMovieQuaternion {
  const half: number = 0.5 * rad;
  const s: number = AutoMovieGeometryMath.sin(half);
  const c: number = AutoMovieGeometryMath.cos(half);
  return AutoMovieGeometryQuaternion.normalize({
    x: axis.x * s,
    y: axis.y * s,
    z: axis.z * s,
    w: c,
  });
}

describe("auditMotionQuality", (): void => {
  test("detectJointPops produces zero residual on smooth fast cubics and recovers exact 1-frame impulse pop amplitude", (): void => {
    const n: number = 41;
    const dt: number = 1 / 60;
    // Fast cubic swing: velocity up to ~12 m/s, zero 4th finite difference identically.
    const smooth: IAutoMovieVector3[] = Array.from({ length: n }, (_, i) => {
      const t: number = i * dt;
      return {
        x: 0.4 + 2.5 * t - 3.0 * t * t + 4.0 * t * t * t,
        y: 0.9 - 1.2 * t + 5.0 * t * t - 2.5 * t * t * t,
        z: 1.0 + 6.0 * t + 1.5 * t * t - 3.5 * t * t * t,
      };
    });

    const clean = auditMotionQuality.detectJointPops(smooth);
    assert.deepEqual(clean.pops, []);
    assert.ok(clean.maxResidual < 1e-12, `cubic 4th diff must vanish: ${clean.maxResidual}`);

    // Fast sinusoidal swing (non-polynomial) stays smoothly below pop threshold.
    const sinusoidal: IAutoMovieVector3[] = Array.from({ length: n }, (_, i) => {
      const theta: number = (2 * Math.PI * i) / 40;
      return {
        x: 0.35 * AutoMovieGeometryMath.sin(theta),
        y: 0.5 + 0.25 * AutoMovieGeometryMath.cos(theta),
        z: 0.8 * (i / 40),
      };
    });
    const cleanSin = auditMotionQuality.detectJointPops(sinusoidal);
    assert.deepEqual(cleanSin.pops, [], "smooth fast sinusoidal swing must not be flagged as a pop");

    // Inject a single 1-frame knee pop of 0.024 m at frame 20 into the fast cubic swing.
    const popAmp: number = 0.024;
    const popped: IAutoMovieVector3[] = smooth.map((p, i) =>
      i === 20 ? { x: p.x, y: p.y + popAmp, z: p.z } : p,
    );
    const detected = auditMotionQuality.detectJointPops(popped);
    assert.equal(detected.pops.length, 1, `expected exactly 1 pop, got ${JSON.stringify(detected.pops)}`);
    assert.equal(detected.pops[0]!.frame, 20);
    assert.ok(
      Math.abs(detected.pops[0]!.displacement - popAmp) < 1e-11,
      `expected exact pop amplitude ${popAmp}, got ${detected.pops[0]!.displacement}`,
    );

    // Inject two independent 1-frame pops at frames 12 and 30 on the sinusoidal swing.
    const doublePopped: IAutoMovieVector3[] = sinusoidal.map((p, i) =>
      i === 12
        ? { x: p.x + 0.015, y: p.y, z: p.z }
        : i === 30
          ? { x: p.x, y: p.y - 0.02, z: p.z }
          : p,
    );
    const detectedTwo = auditMotionQuality.detectJointPops(doublePopped);
    assert.deepEqual(detectedTwo.pops.map((p) => p.frame), [12, 30]);
    assert.ok(Math.abs(detectedTwo.pops[0]!.displacement - 0.015) < 5e-4);
    assert.ok(Math.abs(detectedTwo.pops[1]!.displacement - 0.02) < 5e-4);

    // Short sequence (< 5 frames) safely returns zero pops without NaN.
    const shortRes = auditMotionQuality.detectJointPops(smooth.slice(0, 4));
    assert.deepEqual(shortRes.pops, []);
    assert.equal(shortRes.maxResidual, 0);
  });

  test("measureFootSlide returns zero on stationary and moving-deck plants and catches linear slide and yaw scrub on sole corners", (): void => {
    const soleCorners: readonly IAutoMovieVector3[] = [
      { x: -0.04, y: 0, z: -0.15 },
      { x: 0.04, y: 0, z: -0.15 },
      { x: 0.04, y: 0, z: 0.1 },
      { x: -0.04, y: 0, z: 0.1 },
    ];
    const n: number = 21;

    // Planted sole fixed in a moving, yawing deck has zero horizontal slide in deck frame.
    const localAnchor: IAutoMovieRigidTransform = {
      position: { x: 0.1, y: 0, z: 0.3 },
      rotation: IDENTITY_ROT,
    };
    const movingClean: auditMotionQuality.measureFootSlide.IWorldSample[] = Array.from({ length: n }, (_, i) => {
      const t: number = i / 20;
      const deckRot: IAutoMovieQuaternion = axisAngleQuat({ x: 0, y: 1, z: 0 }, 0.8 * t);
      const deckPos: IAutoMovieVector3 = { x: 0.5 * t, y: 0.1 * t, z: -0.3 * t };
      const supportWorld: IAutoMovieRigidTransform = { position: deckPos, rotation: deckRot };
      const rotatedAnchor = AutoMovieGeometryQuaternion.rotateVector(deckRot, localAnchor.position);
      return {
        supportWorld,
        siteWorld: {
          position: {
            x: deckPos.x + rotatedAnchor.x,
            y: deckPos.y + rotatedAnchor.y,
            z: deckPos.z + rotatedAnchor.z,
          },
          rotation: deckRot,
        },
      };
    });
    const cleanDeck = auditMotionQuality.measureFootSlide(movingClean, [{ startFrame: 0, endFrame: 20 }], {
      corners: soleCorners,
      maxSlide: 0.005,
    });
    assert.ok(cleanDeck.maxSlide < 1e-12, `clean moving-deck plant reported slide=${cleanDeck.maxSlide}`);
    assert.deepEqual(cleanDeck.violations, []);

    // Inject linear horizontal translation slip of 0.018 m along +Z across frames 0..10.
    const linearSlip: IAutoMovieRigidTransform[] = Array.from({ length: 11 }, (_, i) => ({
      position: { x: 0, y: 0, z: 0.0018 * i },
      rotation: IDENTITY_ROT,
    }));
    const slipRes = auditMotionQuality.measureFootSlide(linearSlip, [{ startFrame: 0, endFrame: 10 }], {
      corners: soleCorners,
      maxSlide: 0.005,
    });
    assert.equal(slipRes.violations.length, 1);
    assert.ok(Math.abs(slipRes.maxSlide - 0.018) < 1e-12);
    assert.ok(Math.abs(slipRes.spans[0]!.totalPathSlip - 0.018) < 1e-12);
    assert.equal(slipRes.spans[0]!.worstFrame, 10);

    // Inject in-place yaw scrub of 20 deg around sole origin: origin moves 0 m,
    // but rear heel corner at (-0.04, 0, -0.15) (r = sqrt(0.04^2 + 0.15^2)) sweeps chord 2*r*sin(10 deg).
    const yawRad: number = (20 * Math.PI) / 180;
    const expectedChord: number =
      2 * Math.sqrt(0.04 * 0.04 + 0.15 * 0.15) * AutoMovieGeometryMath.sin(0.5 * yawRad);
    const yawScrub: IAutoMovieRigidTransform[] = Array.from({ length: 11 }, (_, i) => ({
      position: { x: 0, y: 0, z: 0 },
      rotation: axisAngleQuat({ x: 0, y: 1, z: 0 }, (yawRad * i) / 10),
    }));
    const scrubRes = auditMotionQuality.measureFootSlide(yawScrub, [{ startFrame: 0, endFrame: 10 }], {
      corners: soleCorners,
      maxSlide: 0.005,
    });
    assert.equal(scrubRes.violations.length, 1);
    assert.ok(
      Math.abs(scrubRes.maxSlide - expectedChord) < 1e-12,
      `expected corner yaw-scrub chord ${expectedChord}, got ${scrubRes.maxSlide}`,
    );

    // Pure vertical lift without horizontal drift yields zero horizontal slide.
    const verticalOnly: IAutoMovieRigidTransform[] = Array.from({ length: 6 }, (_, i) => ({
      position: { x: 0, y: 0.02 * i, z: 0 },
      rotation: IDENTITY_ROT,
    }));
    const vertRes = auditMotionQuality.measureFootSlide(verticalOnly, [{ startFrame: 0, endFrame: 5 }], {
      corners: soleCorners,
    });
    assert.ok(vertRes.maxSlide < 1e-12);
  });

  test("checkChildChainFollow passes attached and gently curling descendants and flags world-frozen or lagging detached children", (): void => {
    const n: number = 25;
    const localFixed: IAutoMovieQuaternion = axisAngleQuat({ x: 1, y: 0, z: 0 }, 0.35);

    // Rotating palm: turns smoothly by 90 deg about Y across 24 frames.
    const parentRots: IAutoMovieQuaternion[] = Array.from({ length: n }, (_, i) =>
      axisAngleQuat({ x: 0, y: 1, z: 0 }, ((Math.PI / 2) * i) / (n - 1)),
    );

    // 1. Rigidly attached digit: q_child = q_parent * q_localFixed -> zero relative drift.
    const attachedChild: IAutoMovieQuaternion[] = parentRots.map((p) =>
      AutoMovieGeometryQuaternion.normalize(AutoMovieGeometryQuaternion.multiply(p, localFixed)),
    );
    const attachedRes = auditMotionQuality.checkChildChainFollow(parentRots, attachedChild);
    assert.deepEqual(attachedRes.violations, []);
    assert.ok(attachedRes.maxRelativeDriftRad < 1e-11);
    assert.ok(attachedRes.maxRelativeFromStartRad < 1e-11);

    // 2. Smoothly curling digit on stationary palm (no parent turn -> intentional local articulation, not detachment).
    const stillParent: IAutoMovieQuaternion[] = Array.from({ length: n }, () => IDENTITY_ROT);
    const curlingChild: IAutoMovieQuaternion[] = Array.from({ length: n }, (_, i) =>
      axisAngleQuat({ x: 1, y: 0, z: 0 }, (0.6 * i) / (n - 1)),
    );
    const curlRes = auditMotionQuality.checkChildChainFollow(stillParent, curlingChild);
    assert.deepEqual(curlRes.violations, []);

    // 3. Detached digit frozen in world space while palm rotates 90 deg -> detachmentRatio === 1.0!
    const detachedChild: IAutoMovieQuaternion[] = Array.from({ length: n }, () => localFixed);
    const detachedRes = auditMotionQuality.checkChildChainFollow(parentRots, detachedChild);
    assert.ok(detachedRes.violations.length > 0, "detached world-frozen child must trigger violations");
    assert.ok(
      Math.abs(detachedRes.maxDetachmentRatio - 1.0) < 1e-9,
      `expected detachmentRatio=1.0, got ${detachedRes.maxDetachmentRatio}`,
    );
    // Multi-scale check: window 8 catches large drift even though per-frame step is only ~3.75 deg.
    assert.ok(detachedRes.violations.some((v) => v.window === 8));

    // 4. Partially lagging child (follows only 30% of parent turn -> 70% detachment ratio).
    const laggingChild: IAutoMovieQuaternion[] = parentRots.map((_, i) =>
      AutoMovieGeometryQuaternion.normalize(
        AutoMovieGeometryQuaternion.multiply(
          axisAngleQuat({ x: 0, y: 1, z: 0 }, (0.3 * (Math.PI / 2) * i) / (n - 1)),
          localFixed,
        ),
      ),
    );
    const lagRes = auditMotionQuality.checkChildChainFollow(parentRots, laggingChild);
    assert.ok(lagRes.violations.length > 0);
    assert.ok(Math.abs(lagRes.maxDetachmentRatio - 0.7) < 1e-6);

    // 5. Quaternion double-cover (-q === q) on child does not cause false detachment.
    const negatedAttached: IAutoMovieQuaternion[] = attachedChild.map((q, i) =>
      i % 2 === 1 ? { x: -q.x, y: -q.y, z: -q.z, w: -q.w } : q,
    );
    const negRes = auditMotionQuality.checkChildChainFollow(parentRots, negatedAttached);
    assert.deepEqual(negRes.violations, []);
    assert.ok(negRes.maxRelativeDriftRad < 1e-11);
  });
});
