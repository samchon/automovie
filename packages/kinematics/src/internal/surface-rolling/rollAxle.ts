import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { isStill } from "../staged-motion/isStill";
import type { IRollingLead } from "./IRollingLead";
import { placeFixed } from "./placeFixed";

// On a stationary plane a fixed axle turns by signed travel divided by radius.
// Keep the declared cubics, including their one-sided speeds and reversals.
export function rollAxle(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  entry: IAutoMovieResolvedPieces,
  lead: IRollingLead,
): readonly IAutoMovieResolvedPieces[] | null {
  const { spin, steer, pair, held } = lead.roller;
  const { flat, round, surface } = pair;
  const { place, body, interval, holder } = entry;
  const { start, end } = interval;
  if (
    !lead.round || lead.shifts || lead.turns || !held[0] || !held[1] ||
    spin < 0 || steer >= 0 || lead.coordinates.length !== 1 || lead.coordinates[0] !== spin ||
    pair.touch !== null || flat.body === body || holder >= 0 || entry.parted?.length ||
    !place || place.repeats || place.terminal || place.times[0] !== start || place.times.at(-1) !== end ||
    !constant(entry.attitude) || !entry.coordinates.every((one) => !one || constant(one))
  ) return null;
  const { rig } = staging.bodies[body]!;
  const coordinate = rig.coordinates[spin]!;
  if (
    coordinate.least !== -Infinity || coordinate.most !== Infinity || coordinate.by !== null ||
    rig.shares.length || rig.couplings.length
  ) return null;
  if (flat.body >= 0) {
    const supports = pieces.filter((one) => one.body === flat.body);
    const support = supports[0];
    if (
      flat.link !== 0 || supports.length !== 1 || !support || support.holder >= 0 ||
      support.parted?.length || support.interval.start > start || support.interval.end < end ||
      !constant(support.place) || !constant(support.attitude)
    ) return null;
  }

  // findSpin accepts offsets within the staging tolerance. Only roundoff in
  // transforming a coaxial surface is harmless for arbitrarily many turns.
  const { motion } = rig.rig.joints![rig.links[round.link]!.joint]!;
  if (motion.type !== "axes") return null;
  const axis = motion.axes.at(-1)!.direction;
  const { position, rotation } = round.transform;
  const radius = surface.radius + (surface.disc?.radius ?? 0);
  const slack = 64 * Number.EPSILON;
  if (
    radius <= 0 || AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(axis, position)) > slack * radius ||
    (surface.disc && AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(axis, AutoMovieGeometryQuaternion.rotateVector(rotation, surface.disc.axis))) > slack) ||
    surface.points.some((point) => AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(axis, AutoMovieGeometryQuaternion.rotateVector(rotation, point))) > slack * radius)
  ) return null;
  const base = placeFixed(staging, pieces, flat, start, "right");
  const hub = placeFixed(staging, pieces, round, start, "right");
  if (typeof base === "string" || typeof hub === "string") return null;
  const normal = AutoMovieGeometryQuaternion.rotateVector(base.at.rotation, { x: 0, y: 1, z: 0 });
  const axle = AutoMovieGeometryQuaternion.rotateVector(hub.at.rotation, AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.inverse(rotation), axis));
  if (
    Math.abs(AutoMovieGeometryVector3.dot(axle, normal)) > slack ||
    Math.abs(AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(hub.at.position, base.at.position), normal) - radius) >
      staging.staging.tolerance.distance
  ) return null;
  const tangent = AutoMovieGeometryVector3.cross(axle, normal);
  const along = AutoMovieGeometryVector3.scale(tangent, 1 / AutoMovieGeometryVector3.length(tangent));
  const { times, coefficients: source } = place;
  const coefficients = new Float64Array(4 * (times.length - 1));
  let moving = false;
  for (let i = 0; i + 1 < times.length; ++i) {
    if (i > 0) {
      const duration = times[i]! - times[i - 1]!;
      for (let c = 12 * i; c < 12 * i + 12; c += 4)
        if (AutoMovieGeometryCubicPieceOperations.cubicValue(source, c - 12, duration) !== source[c]) return null;
      coefficients[4 * i] = AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, 4 * i - 4, duration);
    }
    for (let power = 1; power <= 3; ++power) {
      const c = 12 * i + power;
      const change = { x: source[c]!, y: source[c + 4]!, z: source[c + 8]! };
      if (AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(along, change)) > slack * AutoMovieGeometryVector3.length(change)) return null;
      const degrees = AutoMovieGeometryMath.degrees(AutoMovieGeometryVector3.dot(along, change) / radius);
      // A quotient by a very small radius can pass the range of a number.
      if (Math.abs(degrees) === Infinity) return null;
      coefficients[4 * i + power] = degrees;
      if (degrees !== 0) moving = true;
    }
  }
  if (!moving) return [];
  const curve: IAutoMovieStagedCurve = { kind: "scalar", width: 1, times, coefficients };
  return [{
    body, holder, interval, place: null, attitude: null,
    still: new Float64Array(rig.coordinates.length),
    coordinates: rig.coordinates.map((_, index) => index === spin ? curve : null),
  }];
}

function constant(curve: IAutoMovieStagedCurve | null): boolean {
  return curve !== null && !curve.repeats && !curve.terminal && isStill(curve.coefficients, curve.width);
}
