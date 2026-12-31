import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { holdsPlace } from "../contact-resting/holdsPlace";
import { activeAt } from "../frame-moving/activeAt";
import { placeFramesIn } from "../frame-moving/placeFramesIn";
import { readPose } from "../frame-moving/readPose";
import { coordinateLimits } from "../joint-keeping/coordinateLimits";
import { certainExcess } from "../least-work/certainExcess";
import { cubicDerivative } from "../least-work/cubicDerivative";
import { rateAllowance } from "../least-work/rateAllowance";
import type { ITimed } from "../leg-solving/ITimed";
import { findPieces } from "../pose-joining/findPieces";

/**
 * Seed a split with two constant accelerations when they lower the peak.
 *
 * For equal endpoint rates the switch at half time minimizes the peak.
 * Keep that improvement even when the minimum still exceeds the limit.
 *
 * When a bearer body's coordinates are eased, any open-root body held in position (`holdsPlace`)
 * by an active relation to that bearer is shifted in `near` by the bearer frame's exact position
 * and linear-velocity delta so the contact solve does not pull sibling joints back toward the old
 * cubic.
 *
 * @returns An eased reference pose when at least one open coordinate strictly lowers peak
 *   acceleration while respecting range and speed bounds, or `null` when no coordinate needs easing.
 */
export function easeInteriorNear(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  open: readonly IAutoMovieResolvedPart.IUnknown[],
  second: number,
  framePieces = findPieces.reader(pieces),
  participants?: Int32Array,
): IAutoMovieStagingResult<IAutoMovieResolvedPose | null> {
  const { passes, staging, schedule } = timed;
  const { tolerance } = staging.staging;
  const eased: Map<
    number,
    Map<number, { readonly value: number; readonly rate: number }>
  > = new Map();

  for (const { body, coordinates } of open) {
    if (coordinates.length === 0) continue;
    const entry = framePieces(body, second, "right");
    if (entry === null) continue;
    const { id, rig } = staging.bodies[body]!;
    for (const coord of coordinates) {
      const curve: IAutoMovieStagedCurve | null | undefined =
        entry.coordinates[coord];
      if (curve === null || curve === undefined) continue;
      const { acceleration, speed } = coordinateLimits(id, rig, coord);
      if (acceleration === null) continue;
      const aMax: number = acceleration.limit.value;
      const vMax: number | null = speed === null ? null : speed.limit.value;
      const spot = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(
        curve.times,
        second,
        "right",
        curve.repeats?.count ?? 1,
      );
      if (spot.outside) continue;
      const t0: number = AutoMovieGeometryCubicPieceOperations.curveKnotSecond(
        curve.times,
        spot.piece,
        spot.pass,
      );
      const t1: number = AutoMovieGeometryCubicPieceOperations.curveKnotSecond(
        curve.times,
        spot.piece + 1,
        spot.pass,
      );
      const h: number = t1 - t0;
      if (second <= t0 || second >= t1) continue;

      const offset: number = 4 * spot.piece;
      const coeffs: Float64Array = curve.coefficients;
      const c0: number = coeffs[offset]! +
        spot.pass * (curve.repeats?.rise?.[0] ??
        0);
      const c1: number = coeffs[offset + 1]!;
      const c2: number = coeffs[offset + 2]!;
      const c3: number = coeffs[offset + 3]!;
      const maxCubicA: number = Math.max(
        Math.abs(2 * c2),
        Math.abs(2 * c2 + 6 * c3 * h),
      );
      const allowed: number = rateAllowance(
        schedule.phases,
        { start: t0, end: t1 },
        aMax,
        2,
        tolerance.time,
      );
      if (maxCubicA <= aMax + allowed) continue;
      const own: Float64Array = Float64Array.of(c0, c1, c2, c3);
      const q0: number = c0;
      const v0: number = c1;
      const q1: number = c0 + h * (c1 + h * (c2 + h * c3));
      const v1: number = c1 + h * (2 * c2 + 3 * h * c3);
      if ((v0 !== v1 || second !== t0 + h / 2) &&
        certainExcess(cubicDerivative(own, 2), h, 2, aMax) > allowed)
        continue;
      const dq: number = q1 - q0;
      const hh: number = h * h;
      // Exact symmetric 2-piece constant-acceleration profile switching at h/2.
      const aFirst: number = (4 * dq - (3 * v0 + v1) * h) / hh;
      const aSecond: number = ((v0 + 3 * v1) * h - 4 * dq) / hh;
      const qMid: number = 0.5 * (q0 + q1) + 0.125 * (v0 - v1) * h;
      const vMid: number = (2 * dq) / h - 0.5 * (v0 + v1);
      const dt: number = second - t0;
      const h1: number = dt;
      const h2: number = t1 - second;
      const q: number =
        dt <= 0.5 * h
          ? q0 + v0 * dt + 0.5 * aFirst * dt * dt
          : qMid +
            vMid * (dt - 0.5 * h) +
            0.5 * aSecond * (dt - 0.5 * h) * (dt - 0.5 * h);
      const v: number =
        dt <= 0.5 * h ? v0 + aFirst * dt : vMid + aSecond * (dt - 0.5 * h);

      const { least, most } = rig.coordinates[coord]!;
      if (q < least || q > most) continue;
      const left: Float64Array = new Float64Array(4);
      const right: Float64Array = new Float64Array(4);
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(left, 0, h1, q0, v0, q, v);
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(right, 0, h2, q, v, q1, v1);
      const maxSplitA: number = Math.max(
        peakAcceleration(left, h1),
        peakAcceleration(right, h2),
      );
      if (maxSplitA >= maxCubicA) continue;
      const leftRange = AutoMovieGeometryCubicPieceOperations.cubicRange(left, 0, 0, h1);
      const rightRange = AutoMovieGeometryCubicPieceOperations.cubicRange(right, 0, 0, h2);
      if (
        leftRange.least < least ||
        leftRange.greatest > most ||
        rightRange.least < least ||
        rightRange.greatest > most
      )
        continue;
      if (vMax !== null) {
        const origSpeedRange = AutoMovieGeometryCubicPieceOperations.cubicRange(
          cubicDerivative(own, 1),
          0,
          0,
          h,
        );
        const speedCeiling: number = Math.max(
          vMax,
          Math.abs(origSpeedRange.least),
          Math.abs(origSpeedRange.greatest),
        );
        const leftSpeed = AutoMovieGeometryCubicPieceOperations.cubicRange(cubicDerivative(left, 1), 0, 0, h1);
        const rightSpeed = AutoMovieGeometryCubicPieceOperations.cubicRange(
          cubicDerivative(right, 1),
          0,
          0,
          h2,
        );
        if (
          Math.abs(leftSpeed.least) > speedCeiling ||
          Math.abs(leftSpeed.greatest) > speedCeiling ||
          Math.abs(rightSpeed.least) > speedCeiling ||
          Math.abs(rightSpeed.greatest) > speedCeiling
        )
          continue;
      }

      let bodyMap = eased.get(body);
      if (bodyMap === undefined) {
        bodyMap = new Map();
        eased.set(body, bodyMap);
      }
      bodyMap.set(coord, { value: q, rate: v });
    }
  }

  if (eased.size === 0) return { success: true, value: null };
  const beforePose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
    passes,
    staging,
    pieces,
    framePieces,
    bodies: participants ?? staging.bodies.keys(),
    second,
    side: "right",
  });
  if (!beforePose.success) return beforePose;

  let easedPose: IAutoMovieResolvedPose = {
    bodies: beforePose.value.bodies.map((one) => {
      const updates = eased.get(one.body);
      if (updates === undefined) return one;
      const values: Float64Array = one.values.slice();
      const rates: Float64Array =
        one.rates === null ? new Float64Array(values.length) : one.rates.slice();
      for (const [coord, { value, rate }] of updates) {
        values[coord] = value;
        rates[coord] = rate;
      }
      return { ...one, values, rates };
    }),
  };

  // Shift any open-root body whose translation is held by an eased bearer along the bearer frame's
  // exact position and velocity delta so `solveSecond` does not fight the eased coordinate.
  const openRoots: ReadonlySet<number> = new Set(
    open.filter(({ root }) => root).map(({ body }) => body),
  );
  if (openRoots.size > 0) {
    const active: readonly number[] = Array.from(
      activeAt(staging, schedule.seconds, second),
    );
    const followerFrames: Map<number, IAutoMovieResolvedFrameFixed> = new Map();
    for (const relation of active) {
      const resolved = staging.statements[relation]!;
      if (resolved.statement.type !== "relation") continue;
      const [a, b] = resolved.frames;
      if (a?.type !== "fixed" || b?.type !== "fixed") continue;
      if (a.body === b.body) continue;
      const aEased: boolean = eased.has(a.body);
      const bEased: boolean = eased.has(b.body);
      if (aEased === bEased) continue;
      const [bearerFrame, heldBody]: readonly [
        IAutoMovieResolvedFrameFixed,
        number,
      ] = aEased ? [a, b.body] : [b, a.body];
      if (
        !openRoots.has(heldBody) ||
        followerFrames.has(heldBody) ||
        !holdsPlace(staging, heldBody, relation)
      )
        continue;
      followerFrames.set(heldBody, bearerFrame);
    }
    if (followerFrames.size > 0) {
      const entries = [...followerFrames.entries()];
      const frames: readonly IAutoMovieResolvedFrameFixed[] = entries.map(
        ([, frame]) => frame,
      );
      const beforePlaced = placeFramesIn({
        passes,
        staging,
        pose: beforePose.value,
        frames,
        relations: [],
      });
      if (!beforePlaced.success) return beforePlaced;
      const afterPlaced = placeFramesIn({
        passes,
        staging,
        pose: easedPose,
        frames,
        relations: [],
      });
      if (!afterPlaced.success) return afterPlaced;
      const shifts: Map<
        number,
        { readonly dp: IAutoMovieVector3; readonly dv: IAutoMovieVector3 }
      > = new Map();
      for (let i: number = 0; i < entries.length; ++i) {
        const [heldBody] = entries[i]!;
        const oldF = beforePlaced.value[i]!;
        const newF = afterPlaced.value[i]!;
        const dp: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
          newF.at.position,
          oldF.at.position,
        );
        const dv: IAutoMovieVector3 =
          oldF.velocity !== null && newF.velocity !== null
            ? AutoMovieGeometryVector3.subtract(newF.velocity.linear, oldF.velocity.linear)
            : { x: 0, y: 0, z: 0 };
        shifts.set(heldBody, { dp, dv });
      }
      easedPose = {
        bodies: easedPose.bodies.map((one) => {
          const shift = shifts.get(one.body);
          if (shift === undefined) return one;
          return {
            ...one,
            root: {
              position: AutoMovieGeometryVector3.add(one.root.position, shift.dp),
              rotation: one.root.rotation,
            },
            velocity:
              one.velocity === null
                ? null
                : {
                    linear: AutoMovieGeometryVector3.add(one.velocity.linear, shift.dv),
                    angular: one.velocity.angular,
                  },
          };
        }),
      };
    }
  }

  return { success: true, value: easedPose };
}

function peakAcceleration(coefficients: Float64Array, span: number): number {
  return Math.max(
    Math.abs(2 * coefficients[2]!),
    Math.abs(2 * coefficients[2]! + 6 * coefficients[3]! * span),
  );
}
