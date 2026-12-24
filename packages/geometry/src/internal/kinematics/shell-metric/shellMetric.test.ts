import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { fromAxisAngleVector } from "../../rotation/fromAxisAngleVector";
import { prepareSlerp } from "../../rotation/quaternion/prepareSlerp";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { measureRigidTransformShellError } from "./measureRigidTransformShellError";
import { measureShellPointError } from "./measureShellPointError";
import { stripKeyframesByShellError } from "./stripKeyframesByShellError";

function interpolateTransforms(
  a: readonly IAutoMovieRigidTransform[],
  b: readonly IAutoMovieRigidTransform[],
  alpha: number,
): IAutoMovieRigidTransform[] {
  return a.map((ta, i): IAutoMovieRigidTransform => {
    const tb: IAutoMovieRigidTransform = b[i]!;
    const slerp = prepareSlerp(ta.rotation, tb.rotation);
    return {
      position: {
        x: ta.position.x + alpha * (tb.position.x - ta.position.x),
        y: ta.position.y + alpha * (tb.position.y - ta.position.y),
        z: ta.position.z + alpha * (tb.position.z - ta.position.z),
      },
      rotation: slerp(alpha),
    };
  });
}

describe("ACL object-space shell-point error metric and keyframe stripping", (): void => {
  test("measureRigidTransformShellError matches exact sphere supremum over sampled shell points", (): void => {
    const exact: IAutoMovieRigidTransform = {
      position: { x: 0.3, y: 1.1, z: -0.2 },
      rotation: fromAxisAngleVector({ x: 0.4, y: -0.7, z: 0.2 }),
    };
    const candidate: IAutoMovieRigidTransform = {
      position: { x: 0.32, y: 1.07, z: -0.15 },
      rotation: fromAxisAngleVector({ x: 0.55, y: -0.5, z: 0.31 }),
    };
    const r: number = 0.65;
    const closedForm: number = measureRigidTransformShellError(exact, candidate, r);

    const displaced = (p: { x: number; y: number; z: number }): { x: number; y: number; z: number } => {
      const w0 = rotateVector(exact.rotation, p);
      const w1 = rotateVector(candidate.rotation, p);
      return {
        x: w1.x + candidate.position.x - (w0.x + exact.position.x),
        y: w1.y + candidate.position.y - (w0.y + exact.position.y),
        z: w1.z + candidate.position.z - (w0.z + exact.position.z),
      };
    };

    // The closed form must dominate every point of a Fibonacci sphere.
    const samples: number = 4000;
    const goldenAngle: number = Math.PI * (3 - Math.sqrt(5));
    let sampledMax: number = 0;
    let farthest = { x: r, y: 0, z: 0 };
    for (let i: number = 0; i < samples; ++i) {
      const y: number = 1 - (2 * (i + 0.5)) / samples;
      const rad: number = Math.sqrt(Math.max(0, 1 - y * y));
      const theta: number = goldenAngle * i;
      const p = { x: r * Math.cos(theta) * rad, y: r * y, z: r * Math.sin(theta) * rad };
      const { x, y: up, z } = displaced(p);
      const d: number = Math.hypot(x, up, z);
      if (d <= sampledMax) continue;
      sampledMax = d;
      farthest = p;
    }
    assert.ok(closedForm + 1e-12 >= sampledMax, `closed=${closedForm} sampled=${sampledMax}`);
    // A point of the sphere reaches it. The displacement is convex in the point,
    // so going to where its gradient M^T (M p + t) points never lowers it. The
    // part along the axis falls by sr / (sr + t) a step, below 0.8 here.
    const conjugate = ({ x, y, z, w }: IAutoMovieQuaternion): IAutoMovieQuaternion => ({ x: -x, y: -y, z: -z, w });
    for (let step: number = 0; step < 200; ++step) {
      const d = displaced(farthest);
      const [a, b] = [rotateVector(conjugate(candidate.rotation), d), rotateVector(conjugate(exact.rotation), d)];
      const scale: number = r / Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
      farthest = { x: scale * (a.x - b.x), y: scale * (a.y - b.y), z: scale * (a.z - b.z) };
    }
    const end = displaced(farthest);
    const reached: number = Math.hypot(end.x, end.y, end.z);
    assert.ok(Math.abs(closedForm - reached) <= 1e-12, `closed=${closedForm} reached=${reached}`);

    // Pure rotation oracle: 2 * r * sin(angle / 2), including tiny angles.
    for (const angle of [1e-12, 1e-5, 0.8, Math.PI]) {
      const q0: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
      const q1: IAutoMovieQuaternion = fromAxisAngleVector({ x: 0, y: angle, z: 0 });
      const err: number = measureRigidTransformShellError(
        { position: { x: 0, y: 0, z: 0 }, rotation: q0 },
        { position: { x: 0, y: 0, z: 0 }, rotation: q1 },
        r,
      );
      const expected: number = 2 * r * Math.sin(angle / 2);
      assert.ok(Math.abs(err - expected) <= 1e-14 * Math.max(1, expected));
    }
  });

  test("strips all interior keyframes of linear rigid motion while keeping endpoints", (): void => {
    const count: number = 25;
    const times: number[] = Array.from({ length: count }, (_, i) => i / (count - 1));
    const qStart: IAutoMovieQuaternion = fromAxisAngleVector({ x: 0.1, y: 0.2, z: -0.1 });
    const qEnd: IAutoMovieQuaternion = fromAxisAngleVector({ x: -0.4, y: 1.1, z: 0.3 });
    const slerp = prepareSlerp(qStart, qEnd);
    const poses: IAutoMovieRigidTransform[][] = times.map((t) => [
      {
        position: { x: 1 + 2 * t, y: 0.5 - t, z: -0.2 + 0.8 * t },
        rotation: slerp(t),
      },
    ]);
    const result = stripKeyframesByShellError(
      times,
      poses,
      [0.5],
      1e-6,
      (l, r, t) =>
        interpolateTransforms(
          poses[l]!,
          poses[r]!,
          (t - times[l]!) / (times[r]! - times[l]!),
        ),
    );
    assert.deepEqual(result.keptIndices, [0, count - 1]);
    assert.ok(result.maxErrorMetres <= 1e-12);
  });

  test("certifies worst-case object-space error <= toleranceMetres and respects pinned seams", (): void => {
    const count: number = 61;
    const times: number[] = Array.from({ length: count }, (_, i) => i / (count - 1));
    // Two-bone chain: proximal bone (r = 0.8 m) + distal bone (r = 0.08 m).
    const poses: IAutoMovieRigidTransform[][] = times.map((t) => [
      {
        position: { x: 0.2 * Math.sin(Math.PI * t), y: 1.0, z: 0.1 * t },
        rotation: fromAxisAngleVector({ x: 0.6 * Math.sin(2 * Math.PI * t), y: 0.3 * t, z: 0 }),
      },
      {
        position: { x: 0.5 * t, y: 1.2 + 0.05 * Math.cos(3 * Math.PI * t), z: 0.3 * t },
        rotation: fromAxisAngleVector({ x: 0, y: 0, z: 0.9 * Math.sin(3 * Math.PI * t) }),
      },
    ]);
    const shellRadii: readonly number[] = [0.8, 0.08];
    const tolerance: number = 1e-3;
    const pinnedIndex: number = 30;
    const evalInterp = (
      l: number,
      r: number,
      t: number,
    ): IAutoMovieRigidTransform[] =>
      interpolateTransforms(
        poses[l]!,
        poses[r]!,
        (t - times[l]!) / (times[r]! - times[l]!),
      );

    const stripped = stripKeyframesByShellError(
      times,
      poses,
      shellRadii,
      tolerance,
      evalInterp,
      { pinnedIndices: [pinnedIndex] },
    );

    assert.equal(stripped.keptIndices[0], 0);
    assert.equal(stripped.keptIndices[stripped.keptIndices.length - 1], count - 1);
    assert.ok(stripped.keptIndices.includes(pinnedIndex));
    assert.ok(stripped.keptIndices.length < count);
    assert.ok(stripped.maxErrorMetres <= tolerance);

    // Independently verify EVERY single original sample against the stripped track.
    let actualMax: number = 0;
    let spanIdx: number = 0;
    for (let j: number = 0; j < count; ++j) {
      while (
        spanIdx + 1 < stripped.keptIndices.length &&
        stripped.keptIndices[spanIdx + 1]! < j
      )
        ++spanIdx;
      const l: number = stripped.keptIndices[spanIdx]!;
      const r: number = stripped.keptIndices[Math.min(spanIdx + 1, stripped.keptIndices.length - 1)]!;
      const candidate = l === j ? poses[l]! : r === j ? poses[r]! : evalInterp(l, r, times[j]!);
      const err: number = measureShellPointError(poses[j]!, candidate, shellRadii);
      assert.ok(err <= tolerance + 1e-15, `sample ${j}: err=${err} > tol=${tolerance}`);
      if (err > actualMax) actualMax = err;
    }
    assert.ok(Math.abs(actualMax - stripped.maxErrorMetres) <= 1e-15);

    // Larger shell radius retains at least as many keyframes as a smaller radius.
    const smallShell = stripKeyframesByShellError(times, poses, [0.05, 0.05], tolerance, evalInterp);
    const largeShell = stripKeyframesByShellError(times, poses, [1.2, 0.05], tolerance, evalInterp);
    assert.ok(largeShell.keptIndices.length >= smallShell.keptIndices.length);
  });
});
