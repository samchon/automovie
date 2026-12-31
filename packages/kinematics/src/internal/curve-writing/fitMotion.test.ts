import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryTolerance,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { stagingFinding } from "../finding-placing/stagingFinding";
import { fitMotion } from "./fitMotion";

/** Seconds of a windup and the turning speed that it gains, radians per second. */
const [LENGTH, SPEED]: readonly [number, number] = [0.2, 0.35];
const [DEGREE, TOLERANCE]: readonly [number, number] = [Math.PI / 180, 0.1];

/** Angle about the upright and its first two changes, where a turn sets in at rest and reaches its speed without an acceleration. */
function turnAt(second: number): readonly [angle: number, rate: number, change: number] {
  const u: number = second / LENGTH;
  return [
    SPEED * LENGTH * u * u * u * (-4 + 7 * u - 3 * u * u),
    SPEED * u * u * (-12 + 28 * u - 15 * u * u),
    (SPEED / LENGTH) * u * (-24 + 84 * u - 60 * u * u),
  ];
}

function fit(turning?: number): { readonly attitude: IAutoMovieStagedCurve; readonly reads: number } {
  let reads: number = 0;
  const fitted = fitMotion({
    interval: { start: 0, end: LENGTH }, bends: [0, LENGTH], name: "The root", tell: () => assert.fail("a finding"),
    tolerance: { distance: 0.001, angle: TOLERANCE, time: 0.001 },
    read: (second) => {
      ++reads;
      const [angle, rate]: readonly number[] = turnAt(second);
      const [sin, cos] = [AutoMovieGeometryMath.sin(angle! / 2), AutoMovieGeometryMath.cos(angle! / 2)];
      return { success: true, value: {
        place: { values: new Float64Array(3), rates: new Float64Array(3) },
        attitude: { values: Float64Array.of(0, sin, 0, cos), rates: Float64Array.of(0, (cos * rate!) / 2, 0, (-sin * rate!) / 2) },
      } };
    },
    ...(turning !== undefined && { turning }),
  });
  assert.ok(fitted.success);
  return { attitude: fitted.value.attitude, reads };
}

/** Greatest error of the turning acceleration at both ends of all pieces, degrees per second squared. */
function worstOf({ times, coefficients }: IAutoMovieStagedCurve): number {
  let worst: number = 0;
  for (let piece: number = 0; piece < times.length - 1; ++piece)
    for (const second of [times[piece]!, times[piece + 1]!]) {
      const [angle, rate, change]: readonly number[] = turnAt(second);
      const wanted: number = (AutoMovieGeometryMath.cos(angle! / 2) * change!) / 2 - (AutoMovieGeometryMath.sin(angle! / 2) * rate! * rate!) / 4;
      worst = Math.max(worst, Math.abs(2 * (AutoMovieGeometryCubicPieceOperations.cubicAcceleration(coefficients, 16 * piece + 4, second - times[piece]!) - wanted)));
    }
  return worst / DEGREE;
}

test("a missing frame bound leaves a warning even when a hidden excursion is recovered", () => {
  const wave = (t: number): number => 0.1 * AutoMovieGeometryMath.sin(4 * Math.PI * t) ** 2;
  for (const requested of [false, true]) {
    const warnings: string[] = [];
    const reads: number[] = [];
    const fitted = fitMotion({
      interval: { start: 0, end: 1 }, bends: [0, 1], name: "Returning frame",
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      ...(requested ? { bound: () => null } : {}),
      tell: ({ kind }) => { warnings.push(kind); },
      read: (second) => {
        reads.push(second);
        return { success: true, value: {
          place: {
            values: Float64Array.of(wave(second), 0, 0),
            rates: Float64Array.of(0.4 * Math.PI * AutoMovieGeometryMath.sin(8 * Math.PI * second), 0, 0),
          },
          attitude: { values: Float64Array.of(0, 0, 0, 1), rates: new Float64Array(4) },
        } };
      },
    });
    assert.ok(fitted.success);
    assert.equal(new Set(reads).size, reads.length);
    const out: Float64Array = new Float64Array(3);
    const errors: number[] = Array.from({ length: 257 }, (_, i) => {
      const t: number = (i + 0.5) / 257;
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(fitted.value.place, t, "right", out);
      return Math.abs(out[0]! - wave(t));
    });
    if (requested) {
      assert.deepEqual(warnings, ["undecided"]);
      assert.ok(Math.max(...errors) <= 0.001, `${Math.max(...errors)} m across ${fitted.value.place.times.length - 1} pieces`);
    } else {
      assert.deepEqual(warnings, []);
      assert.equal(reads.length, 5);
      assert.ok(Math.max(...errors) > 0.09);
    }
  }
});

test("a turn is written with its acceleration where a load depends on it, and with fewer readings where none does", (): void => {
  const [plain, bound]: readonly ReturnType<typeof fit>[] = [fit(), fit(10)];
  // The angle alone lets one cubic pass that turns the wrong way at the edge.
  assert.ok(worstOf(plain!.attitude) > 30, `${worstOf(plain!.attitude)} deg/s2`);
  assert.ok(worstOf(bound!.attitude) <= 10, `${worstOf(bound!.attitude)} deg/s2`);
  assert.ok(plain!.reads < bound!.reads && bound!.reads < 100, `${plain!.reads} and ${bound!.reads} readings`);
  for (const { attitude } of [plain!, bound!])
    for (let index: number = 0; index <= 40; ++index) {
      const second: number = (LENGTH * index) / 40;
      const values: Float64Array = new Float64Array(4);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(attitude, second, "left", values);
      assert.ok(Math.abs(2 * AutoMovieGeometryMath.asin(values[1]!) - turnAt(second)[0]) <= TOLERANCE * DEGREE);
    }
});

test("fitMotion enforces 3D Euclidean place error, shortest normalized quaternion angle with twist/antipodal signs, combined tip error, and cold probe sharing", (): void => {

  // P0 counterexample: x = y = ±0.004 * 16 * t^2 * (1 - t)^2, z = 0 on [0, 1], identity rotation,
  // no speed request, passed the ACTUAL 0.005 m budget (no /sqrt(3) in test).
  // Per-component error is 0.004 <= 0.005, but Euclidean midpoint error of the flat cubic is 5.657 mm > 5 mm.
  for (const offset of [[0, 0, 0], [250, -400, 750]] as const) {
    for (const sign of [1, -1] as const) {
      for (const posTol of [0.005, 0.001] as const) {
        const coldKeys = new Set<string>();
        let coldReads = 0;
        const amp = sign * 0.004;
        const bump = (t: number): readonly [number, number] => {
          const u = 1 - t;
          return [amp * 16 * t * t * u * u, amp * 32 * t * u * (1 - 2 * t)];
        };
        const fitted = fitMotion({
          interval: { start: 0, end: 1 },
          bends: [0, 1],
          name: "Diagonal bump",
          tell: () => assert.fail("unexpected finding"),
          tolerance: { distance: posTol, angle: 0.5, time: 0.001 },
          read: (second, side) => {
            ++coldReads;
            const key = `${side}:${second}`;
            assert.equal(coldKeys.has(key), false, `duplicate cold probe at ${key}`);
            coldKeys.add(key);
            const [val, rate] = bump(second);
            return {
              success: true,
              value: {
                place: {
                  values: Float64Array.of(offset[0] + val, offset[1] + val, offset[2]),
                  rates: Float64Array.of(rate, rate, 0),
                },
                attitude: {
                  values: Float64Array.of(0, 0, 0, 1),
                  rates: Float64Array.of(0, 0, 0, 0),
                },
              },
            };
          },
        });
        assert.ok(fitted.success);
        assert.ok(
          fitted.value.place.times.length > 2,
          `expected split for sign=${sign}, posTol=${posTol}, offset=${offset.join(",")}`,
        );
        const pos = new Float64Array(3);
        let maxPosErr = 0;
        for (let i = 0; i <= 129; ++i) {
          const t = i / 129;
          AutoMovieGeometryCubicPieceOperations.readStagedCurve(fitted.value.place, t, "right", pos);
          const [val] = bump(t);
          const dx = pos[0]! - (offset[0] + val);
          const dy = pos[1]! - (offset[1] + val);
          const dz = pos[2]! - offset[2];
          maxPosErr = Math.max(maxPosErr, Math.sqrt(dx * dx + dy * dy + dz * dz));
        }
        assert.ok(
          maxPosErr <= posTol,
          `Euclidean error ${maxPosErr} > ${posTol} (sign=${sign}, offset=${offset.join(",")})`,
        );
        assert.equal(coldReads, coldKeys.size);
      }
    }
  }

  // Combined 3D translation + 3D twist rotation (with antipodal -q sign flip for t >= 0.5)
  // passed the ACTUAL 0.5 deg / 0.005 m budget (no /sqrt(3) in test), measuring independent vector norm,
  // shortest normalized quaternion angle, and final rotated+translated 0.2 m tip displacement.
  const extent = 1.0;
  const tipLocal = { x: 0.2, y: 0, z: 0 };
  const worldOffset = [250, -400, 750] as const;
  const exactPoseAt = (t: number) => {
    const a = 2 * Math.PI * t;
    const c = AutoMovieGeometryMath.cos(a);
    const s = AutoMovieGeometryMath.sin(a);
    // Composed yaw + twist rotation so all 4 quaternion components vary smoothly.
    const yaw = 1.5 * Math.PI * t;
    const twist = 0.6 * Math.PI * t;
    const yawRate = 1.5 * Math.PI;
    const twistRate = 0.6 * Math.PI;
    const cy = AutoMovieGeometryMath.cos(yaw / 2);
    const sy = AutoMovieGeometryMath.sin(yaw / 2);
    const cx = AutoMovieGeometryMath.cos(twist / 2);
    const sx = AutoMovieGeometryMath.sin(twist / 2);
    // q = qYaw(y) * qTwist(x) = (cy*sx, sy*cx, -sy*sx, cy*cx)
    const qx = cy * sx;
    const qy = sy * cx;
    const qz = -sy * sx;
    const qw = cy * cx;
    const dqx = -0.5 * sy * yawRate * sx + 0.5 * cy * cx * twistRate;
    const dqy = 0.5 * cy * yawRate * cx - 0.5 * sy * sx * twistRate;
    const dqz = -0.5 * cy * yawRate * sx - 0.5 * sy * cx * twistRate;
    const dqw = -0.5 * sy * yawRate * cx - 0.5 * cy * sx * twistRate;
    const flip = t >= 0.5 ? -1 : 1;
    return {
      pos: [worldOffset[0] + extent * c, worldOffset[1] + extent * s, worldOffset[2]] as const,
      vel: [-2 * Math.PI * extent * s, 2 * Math.PI * extent * c, 0] as const,
      q: [flip * qx, flip * qy, flip * qz, flip * qw] as const,
      dq: [flip * dqx, flip * dqy, flip * dqz, flip * dqw] as const,
    };
  };
  const runAt = (angleDeg: number, posTol: number) => {
    const coldKeys = new Set<string>();
    let reads = 0;
    const fitted = fitMotion({
      interval: { start: 0, end: 1 },
      bends: [0, 1],
      name: "Policy motion",
      tell: () => assert.fail("unexpected finding"),
      tolerance: { distance: posTol, angle: angleDeg, time: 0.001 },
      read: (second, side) => {
        ++reads;
        const key = `${side}:${second}`;
        assert.equal(coldKeys.has(key), false, `shared read cache missed at ${key}`);
        coldKeys.add(key);
        const exact = exactPoseAt(second);
        return {
          success: true,
          value: {
            place: { values: Float64Array.from(exact.pos), rates: Float64Array.from(exact.vel) },
            attitude: { values: Float64Array.from(exact.q), rates: Float64Array.from(exact.dq) },
          },
        };
      },
    });
    assert.ok(fitted.success);
    const pos = new Float64Array(3);
    const quat = new Float64Array(4);
    const tipLength = AutoMovieGeometryVector3.length(tipLocal);
    let maxPosErr = 0;
    let maxAngleDeg = 0;
    let maxTipErr = 0;
    let withinPolicy = true;
    let withinTipBody = true;
    let withinTipLocal = true;
    for (let i = 0; i <= 257; ++i) {
      const t = i / 257;
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(fitted.value.place, t, "right", pos);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(fitted.value.attitude, t, "right", quat);
      const exact = exactPoseAt(t);
      const candPos = { x: pos[0]!, y: pos[1]!, z: pos[2]! };
      const exactPos = { x: exact.pos[0], y: exact.pos[1], z: exact.pos[2] };
      const dist = AutoMovieGeometryTolerance.positionError(candPos, exactPos);
      if (dist > maxPosErr) maxPosErr = dist;
      const candRawQ = { x: quat[0]!, y: quat[1]!, z: quat[2]!, w: quat[3]! };
      const exactRawQ = { x: exact.q[0], y: exact.q[1], z: exact.q[2], w: exact.q[3] };
      const angDeg = AutoMovieGeometryTolerance.rotationErrorDegrees(candRawQ, exactRawQ);
      if (angDeg > maxAngleDeg) maxAngleDeg = angDeg;
      if (
        !AutoMovieGeometryTolerance.withinPosition(candPos, exactPos, extent) ||
        !AutoMovieGeometryTolerance.withinRotation(candRawQ, exactRawQ)
      ) {
        withinPolicy = false;
      }
      const candQ = AutoMovieGeometryQuaternion.normalize(candRawQ);
      const exactQ = AutoMovieGeometryQuaternion.normalize(exactRawQ);
      const candTip = AutoMovieGeometryVector3.add(
        candPos,
        AutoMovieGeometryQuaternion.rotateVector(candQ, tipLocal),
      );
      const exactTip = AutoMovieGeometryVector3.add(
        exactPos,
        AutoMovieGeometryQuaternion.rotateVector(exactQ, tipLocal),
      );
      maxTipErr = Math.max(maxTipErr, AutoMovieGeometryTolerance.positionError(candTip, exactTip));
      if (!AutoMovieGeometryTolerance.withinPosition(candTip, exactTip, extent))
        withinTipBody = false;
      if (!AutoMovieGeometryTolerance.withinPosition(candTip, exactTip, tipLength))
        withinTipLocal = false;
    }
    return {
      reads,
      placePieces: fitted.value.place.times.length - 1,
      attPieces: fitted.value.attitude.times.length - 1,
      maxPosErr,
      maxAngleDeg,
      maxTipErr,
      withinPolicy,
      withinTipBody,
      withinTipLocal,
    };
  };

  // Pass ACTUAL canonical 0.5 deg and 0.5% local extent directly at the fitMotion boundary:
  const policy = runAt(
    AutoMovieGeometryTolerance.POLICY.maxRotationDegrees,
    AutoMovieGeometryTolerance.positionTolerance(extent),
  );
  // Pre-apportion a single 0.5% final-point budget for the 0.2 m tip (tipBudget = 1 mm)
  // between translation and rotation before composition, with zero extra margin:
  const tipLength = AutoMovieGeometryVector3.length(tipLocal);
  const tipBudget = AutoMovieGeometryTolerance.positionTolerance(tipLength);
  const apportioned = runAt(
    Math.min(
      AutoMovieGeometryTolerance.POLICY.maxRotationDegrees,
      AutoMovieGeometryMath.degrees((0.5 * tipBudget) / tipLength),
    ),
    0.5 * tipBudget,
  );
  const strict = runAt(0.05, 0.0005);
  assert.equal(policy.withinPolicy, true, `policy failed shared comparator: ${JSON.stringify(policy)}`);
  assert.equal(policy.withinTipBody, true, `mapped tip failed single body-extent withinPosition: ${JSON.stringify(policy)}`);
  assert.ok(policy.maxAngleDeg > 0 && policy.maxPosErr > 0, `nonzero approx: ${JSON.stringify(policy)}`);
  assert.equal(
    apportioned.withinPolicy && apportioned.withinTipLocal,
    true,
    `pre-apportioned budget failed tip-local withinPosition: ${JSON.stringify(apportioned)}`,
  );
  assert.ok(apportioned.maxTipErr > 0, `expected nonzero tip approx error: ${JSON.stringify(apportioned)}`);
  assert.ok(strict.maxAngleDeg <= 0.05 && strict.maxPosErr <= 0.0005);
  assert.ok(
    policy.reads < strict.reads && policy.placePieces < strict.placePieces && policy.attPieces < strict.attPieces,
    `expected policy (${JSON.stringify(policy)}) to use less work than strict (${JSON.stringify(strict)})`,
  );
});

test("fitMotion preserves reader warnings in exact cold encounter order and multiplicity on single-instant, shared-sample success, and partial failure", (): void => {
  const warn = (label: string) =>
    stagingFinding({
      kind: "undecided",
      severity: "warning",
      segments: [],
      value: null,
      expected: label,
      reason: label,
      fix: label,
    });
  const err = (label: string) =>
    stagingFinding({
      kind: "missing",
      severity: "error",
      segments: [],
      value: null,
      expected: label,
      reason: label,
      fix: label,
    });
  const identityPose = {
    place: { values: Float64Array.of(0, 0, 0), rates: Float64Array.of(0, 0, 0) },
    attitude: { values: Float64Array.of(0, 0, 0, 1), rates: Float64Array.of(0, 0, 0, 0) },
  };

  // 1) Single-instant (end <= start) preserves exact warning order and duplicate multiplicity.
  const single = fitMotion({
    interval: { start: 0.5, end: 0.5 },
    bends: [0.5],
    name: "Single instant",
    tell: () => assert.fail("unexpected tell"),
    tolerance: { distance: 0.005, angle: 0.5, time: 0.001 },
    read: () => ({
      success: true,
      value: identityPose,
      warnings: [warn("w-a"), warn("w-a"), warn("w-b")],
    }),
  });
  assert.ok(single.success);
  assert.deepEqual(
    single.warnings?.map(({ reason }) => reason),
    ["w-a", "w-a", "w-b"],
  );

  // 2) Shared (time, side) cache hits do not duplicate place warnings during attitude fit,
  // while additional cold samples needed only by attitude append in exact encounter order.
  const emitted: string[] = [];
  const multi = fitMotion({
    interval: { start: 0, end: 1 },
    bends: [0, 1],
    name: "Shared warnings",
    tell: () => assert.fail("unexpected tell"),
    tolerance: { distance: 0.005, angle: 0.5, time: 0.001 },
    read: (second, side) => {
      const label = `${side}@${second}`;
      emitted.push(label);
      const half = Math.PI * second;
      return {
        success: true,
        value: {
          place: identityPose.place,
          attitude: {
            values: Float64Array.of(0, AutoMovieGeometryMath.sin(half), 0, AutoMovieGeometryMath.cos(half)),
            rates: Float64Array.of(
              0,
              Math.PI * AutoMovieGeometryMath.cos(half),
              0,
              -Math.PI * AutoMovieGeometryMath.sin(half),
            ),
          },
        },
        warnings: second === 0 ? [warn(label), warn(label)] : [warn(label)],
      };
    },
  });
  assert.ok(multi.success);
  // Attitude splits beyond [0, 1] while place fits in 1 piece, so attitude contributes extra cold probes.
  assert.ok(multi.value.attitude.times.length > 2 && multi.value.place.times.length === 2);
  const expectedWarnings = emitted.flatMap((label) =>
    label === "right@0" ? [label, label] : [label],
  );
  assert.deepEqual(
    multi.warnings?.map(({ reason }) => reason),
    expectedWarnings,
  );

  // 3) Partial failure preserves all strictly prior warnings plus the failing sample's warnings & errors.
  const failed = fitMotion({
    interval: { start: 0, end: 1 },
    bends: [0, 1],
    name: "Partial fail",
    tell: () => assert.fail("unexpected tell"),
    tolerance: { distance: 0.005, angle: 0.5, time: 0.001 },
    read: (second, side) => {
      if (second === 0.25)
        return {
          success: false,
          value: null,
          errors: [err("fail@0.25")],
          warnings: [warn("warn-on-fail@0.25")],
        };
      return {
        success: true,
        value: identityPose,
        warnings: [warn(`${side}@${second}`)],
      };
    },
  });
  assert.equal(failed.success, false);
  assert.deepEqual(failed.errors.map(({ reason }) => reason), ["fail@0.25"]);
  assert.deepEqual(
    failed.warnings?.map(({ reason }) => reason),
    ["right@0", "left@1", "right@0.5", "warn-on-fail@0.25"],
  );
});
