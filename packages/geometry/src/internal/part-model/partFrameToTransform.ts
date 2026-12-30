import type {
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartFrameAim,
  IAutoMoviePartFrameTurns,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { weldDistance } from "../mesh-topology/weldDistance";
import { turnToPlane } from "../model-runtime/turnToPlane";
import { UNIT_TOLERANCE } from "../rig-reading/UNIT_TOLERANCE";
import { multiply } from "../rotation/quaternion/multiply";
import { prepareAxisAngle } from "../rotation/quaternion/prepareAxisAngle";
import { readBasisQuaternion } from "../rotation/readBasisQuaternion";
import { cross, dot, scale, subtract } from "../vectors/vector3";

/**
 * Convert an authored part frame (explicit unit quaternion, facing directions with optional
 * aim, or ordered elemental turns) into a right-handed rigid transform.
 *
 * Rejects non-finite coordinates, non-unit quaternions outside `UNIT_TOLERANCE`, zero or
 * parallel facing directions, coincident aim targets, and non-finite turn angles.
 */
export function partFrameToTransform(
  frame: IAutoMoviePartDeclaredFrame,
  label: string = "frame",
  resolveAim?: (aim: IAutoMoviePartFrameAim) => IAutoMovieVector3,
): IAutoMovieTransform {
  const [tx, ty, tz]: readonly [number, number, number] = frame.xyz;
  if (!isFiniteNumber(tx) || !isFiniteNumber(ty) || !isFiniteNumber(tz)) {
    throw new RangeError(`Expected finite translation coordinates on ${label}.`);
  }
  const translation: IAutoMovieVector3 = { x: tx, y: ty, z: tz };

  if ("type" in frame) {
    if (frame.type === "facing") {
      const rawOut: IAutoMovieVector3 = resolveDirection(
        frame.out,
        translation,
        `${label}.out`,
        resolveAim,
      );
      const outLen: number = hypotBinary64(rawOut.x, rawOut.y, rawOut.z);
      if (!(outLen > 0) || outLen === Infinity) {
        throw new RangeError(`Facing ${label}.out must be a nonzero finite direction.`);
      }
      const yAxis: IAutoMovieVector3 = scale(rawOut, 1 / outLen);

      const rawAlong: IAutoMovieVector3 =
        frame.along === undefined
          ? { x: 1, y: 0, z: 0 }
          : resolveDirection(frame.along, translation, `${label}.along`, resolveAim);
      const alongLen: number = hypotBinary64(rawAlong.x, rawAlong.y, rawAlong.z);
      if (!(alongLen > 0) || alongLen === Infinity) {
        throw new RangeError(`Facing ${label}.along must be a nonzero finite direction.`);
      }
      const alongUnit: IAutoMovieVector3 = scale(rawAlong, 1 / alongLen);
      const perp: IAutoMovieVector3 = subtract(
        alongUnit,
        scale(yAxis, dot(alongUnit, yAxis)),
      );
      const perpLen: number = hypotBinary64(perp.x, perp.y, perp.z);
      if (!(perpLen > PARALLEL_SINE)) {
        throw new RangeError(
          `Facing ${label}.out and ${label}.along are parallel and define no frame.`,
        );
      }
      const xAxis: IAutoMovieVector3 = scale(perp, 1 / perpLen);
      const zAxis: IAutoMovieVector3 = cross(xAxis, yAxis);
      const rotation: IAutoMovieQuaternion = readBasisQuaternion(
        xAxis.x,
        xAxis.y,
        xAxis.z,
        yAxis.x,
        yAxis.y,
        yAxis.z,
        zAxis.x,
        zAxis.y,
        zAxis.z,
        normalizeQuaternion,
        undefined,
      );
      return { translation, rotation, scale: { x: 1, y: 1, z: 1 } };
    }

    // Ordered intrinsic elemental turns: q = q_1 * q_2 * ... * q_n.
    let q: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    for (const [index, turn] of frame.turns.entries()) {
      if (turn.axis !== "x" && turn.axis !== "y" && turn.axis !== "z") {
        throw new RangeError(
          `Expected turn axis "x", "y", or "z" on ${label}.turns[${index}].`,
        );
      }
      const turnAxis: IAutoMovieVector3 =
        turn.axis === "x"
          ? { x: 1, y: 0, z: 0 }
          : turn.axis === "y"
            ? { x: 0, y: 1, z: 0 }
            : { x: 0, y: 0, z: 1 };
      const hasDegrees: boolean = turn.degrees !== undefined;
      const hasProjection: boolean =
        "projection" in turn && turn.projection !== undefined;
      const hasUntil: boolean =
        "until" in turn && turn.until !== undefined;
      const modeCount: number =
        (hasDegrees ? 1 : 0) + (hasProjection ? 1 : 0) + (hasUntil ? 1 : 0);
      if (modeCount > 1) {
        throw new RangeError(
          `Turn on ${label}.turns[${index}] must state only one of degrees, projection, or until.`,
        );
      }
      if (hasUntil) {
        const { until } = turn as IAutoMoviePartFrameTurns.IUntil;
        if (!Array.isArray(until.point) || until.point.length !== 3) {
          throw new RangeError(
            `Expected a 3-element point on ${label}.turns[${index}].until.point.`,
          );
        }
        const [px, py, pz] = until.point;
        if (!isFiniteNumber(px) || !isFiniteNumber(py) || !isFiniteNumber(pz)) {
          throw new RangeError(
            `Expected finite point coordinates on ${label}.turns[${index}].until.point.`,
          );
        }
        if (
          until.plane === null ||
          typeof until.plane !== "object" ||
          "type" in until.plane
        ) {
          throw new RangeError(
            `Expected an explicit xyz/xyzw plane frame on ${label}.turns[${index}].until.plane.`,
          );
        }
        const planeTransform: IAutoMovieTransform = partFrameToTransform(
          until.plane,
          `${label}.turns[${index}].until.plane`,
        );
        if (until.within !== undefined) {
          if (
            !isFiniteNumber(until.within.min) ||
            !isFiniteNumber(until.within.max)
          ) {
            throw new RangeError(
              `Expected finite angle limits on ${label}.turns[${index}].until.within.`,
            );
          }
        }
        const angle: number = turnToPlane(
          { x: 0, y: 0, z: 0 },
          turnAxis,
          { x: px, y: py, z: pz },
          planeTransform,
          until.within === undefined,
          until.within,
        );
        q = multiply(q, prepareAxisAngle(turnAxis)(angle));
        continue;
      }
      if (hasProjection) {
        const { length, projection, sense } = turn as IAutoMoviePartFrameTurns.IProjection;
        if (!isFiniteNumber(length) || !(length > 0)) {
          throw new RangeError(
            `Expected a positive finite segment length on ${label}.turns[${index}].`,
          );
        }
        if (!isFiniteNumber(projection) || Math.abs(projection) > length) {
          throw new RangeError(
            `Expected a finite signed projection within [-length, length] on ${label}.turns[${index}].`,
          );
        }
        if (sense !== "positive" && sense !== "negative") {
          throw new RangeError(
            `Expected turn sense "positive" or "negative" on ${label}.turns[${index}].`,
          );
        }
        // cos(theta) = projection / length with theta in [0, pi], so half-angle
        // cos(theta/2) = sqrt((1 + u) / 2), sin(theta/2) = sqrt((1 - u) / 2) is exact
        // without trig round-trip or 1 - u^2 cancellation.
        const u: number = projection / length;
        const cosHalf: number = Math.sqrt(Math.max(0, 0.5 * (1 + u)));
        const sinHalf: number =
          (sense === "negative" ? -1 : 1) * Math.sqrt(Math.max(0, 0.5 * (1 - u)));
        q = multiply(q, {
          x: turnAxis.x * sinHalf,
          y: turnAxis.y * sinHalf,
          z: turnAxis.z * sinHalf,
          w: cosHalf,
        });
        continue;
      }
      const degrees: number | undefined = turn.degrees;
      if (degrees === undefined || !isFiniteNumber(degrees)) {
        throw new RangeError(
          `Expected a finite turn angle on ${label}.turns[${index}].`,
        );
      }
      q = multiply(q, prepareAxisAngle(turnAxis)(degrees));
    }
    const rotation: IAutoMovieQuaternion = normalizeQuaternion(q.x, q.y, q.z, q.w);
    return { translation, rotation, scale: { x: 1, y: 1, z: 1 } };
  }

  const [qx, qy, qz, qw]: readonly [number, number, number, number] = frame.xyzw;
  const norm: number = hypotBinary64(qx, qy, qz, qw);
  // Quaternion length computation can overflow binary64 on huge components.
  const off: number = Math.abs(norm - 1);
  if (norm > 0 && norm !== Infinity && off <= UNIT_TOLERANCE) {
    const unitScale: number = off <= weldDistance(1) ? 1 : 1 / norm;
    return {
      translation,
      rotation: {
        x: qx * unitScale,
        y: qy * unitScale,
        z: qz * unitScale,
        w: qw * unitScale,
      },
      scale: { x: 1, y: 1, z: 1 },
    };
  }
  throw new RangeError(
    `Expected a unit quaternion on ${label} (length ${norm}, tolerance ${UNIT_TOLERANCE}).`,
  );
}

/** Minimum sine of angle between `out` and `along` for a well-conditioned orthonormal basis. */
const PARALLEL_SINE: number = 1e-9;

function isFiniteNumber(value: number): boolean {
  return Math.abs(value) < Infinity;
}

function resolveDirection(
  spec: readonly [number, number, number] | IAutoMoviePartFrameAim,
  origin: IAutoMovieVector3,
  label: string,
  resolveAim?: (aim: IAutoMoviePartFrameAim) => IAutoMovieVector3,
): IAutoMovieVector3 {
  if (!("to" in spec)) {
    const [dx, dy, dz]: readonly [number, number, number] = spec;
    if (!isFiniteNumber(dx) || !isFiniteNumber(dy) || !isFiniteNumber(dz)) {
      throw new RangeError(`Expected finite direction components on ${label}.`);
    }
    return { x: dx, y: dy, z: dz };
  }
  if (!resolveAim) {
    throw new RangeError(`Aim target on ${label} cannot be resolved in this frame context.`);
  }
  const target: IAutoMovieVector3 = resolveAim(spec as IAutoMoviePartFrameAim);
  const ray: IAutoMovieVector3 = subtract(target, origin);
  const dist: number = hypotBinary64(ray.x, ray.y, ray.z);
  const scaleRef: number = Math.max(
    1,
    hypotBinary64(origin.x, origin.y, origin.z),
    hypotBinary64(target.x, target.y, target.z),
  );
  if (!(dist > weldDistance(scaleRef)) || dist === Infinity) {
    throw new RangeError(
      `Aim target on ${label} coincides with the frame origin and defines no direction.`,
    );
  }
  return ray;
}

function normalizeQuaternion(
  x: number,
  y: number,
  z: number,
  w: number,
): IAutoMovieQuaternion {
  const norm: number = hypotBinary64(x, y, z, w);
  if (!(norm > 0) || norm === Infinity) return { x: 0, y: 0, z: 0, w: 1 };
  const inv: number = 1 / norm;
  return { x: x * inv, y: y * inv, z: z * inv, w: w * inv };
}
