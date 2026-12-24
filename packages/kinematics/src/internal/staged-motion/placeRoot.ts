import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHoldingLink } from "./IHoldingLink";
import type { IRootState } from "./IRootState";

/**
 * Place a root from the values of its two curves.
 *
 * The curve of the attitude is a cubic of four numbers whose length is not 1 inside a
 * piece. With `p` its value, `q = p / |p|` and `r = (p' - q (q . p')) / |p|`, the turning
 * speed is the vector part of `2 r q*`. In a holder the place and the turning speed are
 * those relative to its link, and what the link does is added.
 *
 * @param place Where the first of the three numbers of the place lies in the values.
 * @param attitude Where the first of the four numbers of the attitude lies.
 * @reference Drake `a09e1934` (BSD-3-Clause), `common/trajectories/piecewise_quaternion.cc`,
 *   `ComputeAngularVelocity`: turning speed from a quaternion and its rate, as a method.
 *   The formula here also holds for a quaternion that is not of length 1.
 */
export function placeRoot(
  values: Float64Array,
  rates: Float64Array | null,
  place: number,
  attitude: number,
  holder: IHoldingLink | null,
): IRootState {
  const position: IAutoMovieVector3 = vectorAt(values, place);
  const raw: IAutoMovieQuaternion = quaternionAt(values, attitude);
  const length: number = Math.sqrt(AutoMovieGeometryQuaternion.dot(raw, raw));
  const rotation: IAutoMovieQuaternion = scaled(raw, 1 / length);
  const linear: IAutoMovieVector3 | null = rates && vectorAt(rates, place);
  const angular: IAutoMovieVector3 | null = rates &&
    turningSpeed(rotation, quaternionAt(rates, attitude), length);
  if (!holder)
    return { root: { position, rotation }, velocity: linear && angular && { linear, angular } };

  const at: number = 7 * holder.link;
  const turn: IAutoMovieQuaternion = quaternionAt(holder.frames, at + 3);
  const arm: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    turn,
    position,
  );
  const root: IRootState["root"] = {
    position: AutoMovieGeometryVector3.add(vectorAt(holder.frames, at), arm),
    rotation: AutoMovieGeometryQuaternion.normalize(
      AutoMovieGeometryQuaternion.multiply(turn, rotation),
    ),
  };
  if (!linear || !angular || !holder.velocities)
    return { root, velocity: null };
  const spin: IAutoMovieVector3 = vectorAt(
    holder.velocities,
    6 * holder.link + 3,
  );
  const carried: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
    vectorAt(holder.velocities, 6 * holder.link),
    AutoMovieGeometryVector3.scale(
      AutoMovieGeometryVector3.cross(spin, arm),
      AutoMovieGeometryQuaternion.DEG2RAD,
    ),
  );
  return {
    root,
    velocity: {
      linear: AutoMovieGeometryVector3.add(
        carried,
        AutoMovieGeometryQuaternion.rotateVector(turn, linear),
      ),
      angular: AutoMovieGeometryVector3.add(
        spin,
        AutoMovieGeometryQuaternion.rotateVector(turn, angular),
      ),
    },
  };
}

/** Degrees per second, in the axes in which the attitude is stated. */
function turningSpeed(
  q: IAutoMovieQuaternion,
  rate: IAutoMovieQuaternion,
  length: number,
): IAutoMovieVector3 {
  const along: number = AutoMovieGeometryQuaternion.dot(q, rate);
  const across: IAutoMovieQuaternion = {
    x: rate.x - q.x * along,
    y: rate.y - q.y * along,
    z: rate.z - q.z * along,
    w: rate.w - q.w * along,
  };
  const half: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
    across,
    { x: -q.x, y: -q.y, z: -q.z, w: q.w },
  );
  return AutoMovieGeometryVector3.scale(
    { x: half.x, y: half.y, z: half.z },
    (2 / length) * AutoMovieGeometryRotationOperations.RAD2DEG,
  );
}

function scaled(q: IAutoMovieQuaternion, factor: number): IAutoMovieQuaternion {
  return { x: q.x * factor, y: q.y * factor, z: q.z * factor, w: q.w * factor };
}

function vectorAt(numbers: Float64Array, first: number): IAutoMovieVector3 {
  return { x: numbers[first]!, y: numbers[first + 1]!, z: numbers[first + 2]! };
}

function quaternionAt(
  numbers: Float64Array,
  first: number,
): IAutoMovieQuaternion {
  return {
    x: numbers[first]!,
    y: numbers[first + 1]!,
    z: numbers[first + 2]!,
    w: numbers[first + 3]!,
  };
}
