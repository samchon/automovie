import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { smoothTwoLinkSnap } from "./smoothTwoLinkSnap";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/** Build a walking-stance 2-link chain whose root passes through near-full extension at mid-stance. */
function nearExtensionStance(
  frameCount: number,
  apexHeight: number,
  upperLength: number = 0.45,
  lowerLength: number = 0.45,
): {
  readonly chain: smoothTwoLinkSnap.IChain;
  readonly minShift: Float64Array;
  readonly maxShift: Float64Array;
} {
  const roots: IAutoMovieVector3[] = [];
  const targets: IAutoMovieVector3[] = [];
  const active: Uint8Array = new Uint8Array(frameCount);
  const minShift: Float64Array = new Float64Array(frameCount);
  const maxShift: Float64Array = new Float64Array(frameCount);
  for (let t: number = 0; t < frameCount; ++t) {
    const u: number = frameCount > 1 ? t / (frameCount - 1) : 0;
    // Root travels horizontally over a planted foot while passing near full leg length at u = 0.5.
    const z: number = (u - 0.5) * 0.48;
    const arch: number = 1 - 4 * (u - 0.5) * (u - 0.5);
    const y: number = apexHeight - 0.04 * (1 - arch);
    roots.push({ x: 0, y, z });
    targets.push({ x: 0, y: 0, z: 0 });
    active[t] = 1;
    // Clamp endpoints to preserve span boundary continuity; allow up to 3 cm vertical relief inside.
    const free: boolean = t > 0 && t < frameCount - 1;
    minShift[t] = free ? -0.03 : 0;
    maxShift[t] = free ? 0.03 : 0;
  }
  return {
    chain: { upperLength, lowerLength, roots, targets, active },
    minShift,
    maxShift,
  };
}

describe("smoothTwoLinkSnap", (): void => {
  test("eliminates near-extension knee-snap acceleration and jerk spikes while keeping planted foot exact", (): void => {
    // Full extension is L1 + L2 = 0.90 m; apexHeight = 0.8998 m enters sin(theta) < 0.05.
    const { chain, minShift, maxShift } = nearExtensionStance(25, 0.8998);
    const result = smoothTwoLinkSnap({
      chains: [chain],
      axis: UP,
      minShift,
      maxShift,
      accelerationWeight: 1,
      jerkWeight: 0.5,
      shiftWeight: 4,
    });

    assert.ok(result.iterations > 0, "must perform Gauss-Newton smoothing iterations");
    assert.ok(result.finalObjective < result.initialObjective * 0.5,
      `expected >= 50% objective drop: ${result.initialObjective} -> ${result.finalObjective}`);
    assert.ok(result.peakAccelerationAfter < result.peakAccelerationBefore * 0.5,
      `expected >= 50% peak accel reduction: ${result.peakAccelerationBefore} -> ${result.peakAccelerationAfter}`);
    assert.ok(result.peakJerkAfter < result.peakJerkBefore * 0.5,
      `expected >= 50% peak jerk reduction: ${result.peakJerkBefore} -> ${result.peakJerkAfter}`);

    // Endpoints stay locked at 0; every frame respects shift budget and exact 2-link reach (zero foot slip).
    assert.equal(result.shifts[0], 0);
    assert.equal(result.shifts[24], 0);
    for (let t: number = 0; t < 25; ++t) {
      const s: number = result.shifts[t]!;
      assert.ok(s >= minShift[t]! - 1e-12 && s <= maxShift[t]! + 1e-12, `shift bound at ${t}: ${s}`);
      const root = chain.roots[t]!;
      const target = chain.targets[t]!;
      const dx: number = target.x - root.x;
      const dy: number = target.y - (root.y + s);
      const dz: number = target.z - root.z;
      const dist: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
      assert.ok(dist <= chain.upperLength + chain.lowerLength + 1e-12, `reach exceeded at ${t}: ${dist}`);
      // Verify reported angle matches exact law-of-cosines flexion for the fixed target (zero slip).
      const cosTheta: number = (dist * dist - 0.45 * 0.45 - 0.45 * 0.45) / (2 * 0.45 * 0.45);
      const expectedAngle: number = AutoMovieGeometryMath.acos(Math.max(-1, Math.min(1, cosTheta)));
      assert.ok(Math.abs(result.angles[0]![t]! - expectedAngle) < 1e-12);
    }
  });

  test("stays stable at exact full extension (sin(theta) = 0 < 0.05) and never over-extends active chains", (): void => {
    // At mid-stance (t = 12, z = 0), y = 0.90 === L1 + L2 so sin(theta) === 0 exactly!
    const { chain, minShift, maxShift } = nearExtensionStance(25, 0.9);
    const result = smoothTwoLinkSnap({
      chains: [chain],
      axis: UP,
      minShift,
      maxShift,
      accelerationWeight: 1,
      jerkWeight: 0.25,
      shiftWeight: 2,
    });

    assert.ok(result.iterations > 0);
    assert.ok(result.finalObjective < result.initialObjective);
    // Mid-stance must shift downward (negative) to relieve the exact full-extension kink.
    assert.ok(result.shifts[12]! < -1e-4, `expected downward relief at exact extension, got ${result.shifts[12]}`);
    assert.ok(result.peakAccelerationAfter < result.peakAccelerationBefore * 0.6);
  });

  test("couples two chains sharing one root while ignoring inactive swing frames", (): void => {
    const frameCount: number = 33;
    const { chain: left, minShift, maxShift } = nearExtensionStance(frameCount, 0.8998);
    // Right hip is laterally offset at x = -0.15 over the right planted foot at (-0.15, 0, 0.12)
    // and is planted on frames 20..32 (overlapping left stance 0..24 in double support).
    const rightRoots: IAutoMovieVector3[] = left.roots.map((r) => ({ x: -0.15, y: r.y, z: r.z }));
    const rightTargets: IAutoMovieVector3[] = Array.from({ length: frameCount }, () => ({ x: -0.15, y: 0, z: 0.12 }));
    const rightActive: Uint8Array = new Uint8Array(frameCount);
    for (let t: number = 20; t < frameCount; ++t) rightActive[t] = 1;
    // Left leg is planted on frames 0..24 and swings freely on frames 25..32.
    const leftActive: Uint8Array = new Uint8Array(frameCount);
    for (let t: number = 0; t <= 24; ++t) leftActive[t] = 1;
    // Give right leg an unreachable target on an inactive swing frame (t = 2) to prove inactive frames are ignored.
    rightTargets[2] = { x: -0.15, y: -5, z: 0 };

    const result = smoothTwoLinkSnap({
      chains: [
        { ...left, active: leftActive },
        { upperLength: 0.45, lowerLength: 0.45, roots: rightRoots, targets: rightTargets, active: rightActive },
      ],
      axis: UP,
      minShift,
      maxShift,
      accelerationWeight: 1,
      jerkWeight: 0.25,
      shiftWeight: 4,
    });

    assert.ok(result.iterations > 0);
    assert.ok(result.finalObjective < result.initialObjective);
    // Both planted windows stay strictly reach-feasible.
    for (let t: number = 20; t < frameCount; ++t) {
      const r = rightRoots[t]!;
      const p = rightTargets[t]!;
      const dy: number = p.y - (r.y + result.shifts[t]!);
      const dist: number = Math.sqrt((p.x - r.x) * (p.x - r.x) + dy * dy + (p.z - r.z) * (p.z - r.z));
      assert.ok(dist <= 0.9 + 1e-12);
    }
  });

  test("banded Cholesky solve scales strictly linearly O(T) across timeline lengths", (): void => {
    const run = (n: number) => {
      const { chain, minShift, maxShift } = nearExtensionStance(n, 0.8995);
      return smoothTwoLinkSnap({
        chains: [chain],
        axis: UP,
        minShift,
        maxShift,
        maxIterations: 4,
        relativeTolerance: 0,
        shiftTolerance: 0,
      });
    };
    const small = run(32);
    const large = run(256);
    assert.equal(small.iterations, 4);
    assert.equal(large.iterations, 4);
    // Exact half-bandwidth 3 Cholesky + forward/backward solve uses <= 22 inner ops per frame per factor.
    // For T = 256 (8x larger than T = 32), linear scaling gives ~8x ops (dense O(T^3) would be 512x!).
    const opsPerFrameSmall: number = small.bandOperations / (32 * small.iterations);
    const opsPerFrameLarge: number = large.bandOperations / (256 * large.iterations);
    assert.ok(opsPerFrameSmall <= 24, `expected O(1) ops/frame/iter, got ${opsPerFrameSmall}`);
    assert.ok(opsPerFrameLarge <= 24, `expected O(1) ops/frame/iter, got ${opsPerFrameLarge}`);
    assert.ok(large.bandOperations <= 10 * small.bandOperations,
      `expected ~8x linear work growth for 8x frames, got ${large.bandOperations} vs ${small.bandOperations}`);
  });

  test("preserves exact constant angular velocity on nonuniform timestamps and detects speed jumps", (): void => {
    // Reviewer counterexample: t = [0, 0.01, 0.11], constant 1 rad/s flexion theta = [0.20, 0.21, 0.31].
    // Two 0.5 m links vertical have |root - target| = cos(theta / 2) since law of cosines gives
    // d^2 = 2 * 0.5^2 * (1 + cos(theta)) = cos^2(theta / 2).
    const seconds: Float64Array = Float64Array.of(0, 0.01, 0.11);
    const thetas: readonly number[] = [0.2, 0.21, 0.31];
    const roots: IAutoMovieVector3[] = thetas.map((th) => ({
      x: 0,
      y: AutoMovieGeometryMath.cos(th / 2),
      z: 0,
    }));
    const targets: IAutoMovieVector3[] = thetas.map(() => ({ x: 0, y: 0, z: 0 }));
    const result = smoothTwoLinkSnap({
      chains: [{ upperLength: 0.5, lowerLength: 0.5, roots, targets, active: Uint8Array.of(1, 1, 1) }],
      axis: UP,
      seconds,
      minShift: Float64Array.of(0, -0.05, 0),
      maxShift: Float64Array.of(0, 0.05, 0),
      accelerationWeight: 1,
      jerkWeight: 0,
      shiftWeight: 1,
    });

    assert.equal(result.feasible, true);
    assert.equal(result.findings.length, 0);
    // Old index-based difference reported |Delta^2 theta| = 0.09 and moved the correct middle root!
    // Exact divided difference is 0 up to binary64 conditioning (~2/(h0*h1)*eps ~ 1e-12).
    assert.ok(result.peakAccelerationBefore < 1e-10, `expected ~0 acceleration, got ${result.peakAccelerationBefore}`);
    assert.equal(result.iterations, 0);
    assert.equal(result.shifts[1], 0);

    // Conversely, equal angle increments [0.20, 0.25, 0.30] on nonuniform t = [0, 0.01, 0.11] hide a
    // real speed jump (5 rad/s -> 0.5 rad/s) and MUST register nonzero acceleration and smooth it.
    const kinkThetas: readonly number[] = [0.2, 0.25, 0.3];
    const kinkRoots: IAutoMovieVector3[] = kinkThetas.map((th) => ({
      x: 0,
      y: AutoMovieGeometryMath.cos(th / 2),
      z: 0,
    }));
    const kink = smoothTwoLinkSnap({
      chains: [{ upperLength: 0.5, lowerLength: 0.5, roots: kinkRoots, targets, active: Uint8Array.of(1, 1, 1) }],
      axis: UP,
      seconds,
      minShift: Float64Array.of(0, -0.05, 0),
      maxShift: Float64Array.of(0, 0.05, 0),
      accelerationWeight: 1,
      jerkWeight: 0,
      shiftWeight: 1,
    });
    assert.ok(kink.peakAccelerationBefore > 80, `expected speed-jump acceleration ~81.8, got ${kink.peakAccelerationBefore}`);
    assert.ok(kink.iterations > 0);
    assert.ok(kink.peakAccelerationAfter < kink.peakAccelerationBefore * 0.5);
  });

  test("splits stencils across anchor/segment changes and rejects pre-existing overstretch with findings", (): void => {
    const { chain, minShift, maxShift } = nearExtensionStance(9, 0.8998);
    // Split into two segments at frame 4 even though every frame has active === 1.
    const segmentIds: Int32Array = Int32Array.of(0, 0, 0, 0, 1, 1, 1, 1, 1);
    const segmented = smoothTwoLinkSnap({
      chains: [{ ...chain, segmentIds }],
      axis: UP,
      minShift,
      maxShift,
      accelerationWeight: 1,
      jerkWeight: 0,
      shiftWeight: 1,
    });
    assert.equal(segmented.feasible, true);
    // Frame 4 has apex height 0.8998; without crossing the segment boundary [3 -> 4], frame 3..5 stencil is omitted.
    const unsegmented = smoothTwoLinkSnap({
      chains: [chain],
      axis: UP,
      minShift,
      maxShift,
      accelerationWeight: 1,
      jerkWeight: 0,
      shiftWeight: 1,
    });
    assert.ok(
      segmented.peakAccelerationBefore < unsegmented.peakAccelerationBefore,
      "splitting across segment change must exclude cross-boundary kink",
    );

    // Pre-existing overstretch (distance 0.95 > L1 + L2 = 0.90) on a locked or active frame must NOT
    // be silently widened or clipped: it must report an overstretched finding and leave shifts unchanged.
    const overstretched = smoothTwoLinkSnap({
      chains: [{
        upperLength: 0.45,
        lowerLength: 0.45,
        roots: [{ x: 0, y: 0.85, z: 0 }, { x: 0, y: 0.95, z: 0 }, { x: 0, y: 0.85, z: 0 }],
        targets: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }],
        active: Uint8Array.of(1, 1, 1),
      }],
      axis: UP,
      minShift: Float64Array.of(0, 0, 0),
      maxShift: Float64Array.of(0, 0, 0),
    });
    assert.equal(overstretched.feasible, false);
    assert.equal(overstretched.iterations, 0);
    assert.equal(overstretched.findings.length, 1);
    assert.equal(overstretched.findings[0]!.kind, "overstretched");
    assert.equal(overstretched.findings[0]!.frame, 1);
    assert.ok(Math.abs(overstretched.findings[0]!.distance - 0.95) < 1e-12);
    assert.ok(Math.abs(overstretched.findings[0]!.limit - 0.9) < 1e-12);
  });
});
