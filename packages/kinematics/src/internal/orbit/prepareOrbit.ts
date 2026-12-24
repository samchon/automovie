import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieMotionCourseOrbit as Orbit } from "@automovie/interface";

import { prepareMeanOrbitalAnomaly } from "./prepareMeanOrbitalAnomaly";
import { prepareOrbitalPerifocal } from "./prepareOrbitalPerifocal";

/** Prepare the serializable two-body clock and the first passage at each apsis. */
export function prepareOrbit({ entry, mu, epoch }: Orbit) {
  if (!(mu > 0 && Number.isFinite(mu) && Number.isFinite(epoch))) return null;
  const initial = conic(entry, mu);
  if (!initial) return null;
  const { p, e, nu } = initial;
  if (
    !(p > 0 &&
    e >= 0 &&
    e !== 1) ||
    (e > 1 &&
    !(Math.abs(nu) <
    Math.acos(-1 / e)))
  )
    return null;
  const a = p / Math.abs((1 - e) * (1 + e));
  const motion = Math.sqrt(mu / a) / a;
  const mean = e === 0 ? nu : prepareMeanOrbitalAnomaly(e)(nu);
  const turn = 2 * Math.PI;
  const period = e < 1 ? turn / motion : Infinity;
  const speed = Math.sqrt(mu / p);
  const radius = p / (1 + e);
  if (!(motion > 0 && speed > 0 && radius > 0 &&
      [motion, mean, speed * (1 + e), mu / radius / radius, p / (1 - e)].every(Number.isFinite))) return null;
  const instants = e < 1
    ? [
        {
          name: "periapsis1",
          time: epoch + M.positiveModulo(-mean, turn) / motion,
        },
        {
          name: "apoapsis1",
          time: epoch + M.positiveModulo(Math.PI - mean, turn) / motion,
        },
      ]
    : mean <= 0
      ? [{ name: "periapsis1", time: epoch - mean / motion }]
      : [];
  if (instants.some(({ time }) => !Number.isFinite(time))) return null;
  return { ...initial, epoch, mu, mean, motion, period, speed, instants };
}

// poliastro 21fd771 core/elements.py rv2coe. Retain the eccentricity
// vector directly so an equatorial or circular orbit needs no node angle.
function conic(entry: Orbit["entry"], mu: number) {
  if ("semiMajor" in entry) {
    const { eccentricity: e, semiMajor: a, inclination, node, periapsis, anomaly } = entry;
    if (!(inclination >= 0 && inclination <= 180) ||
        ![node, periapsis, anomaly].every(Number.isFinite)) return null;
    const axes = prepareOrbitalPerifocal(
      inclination * Q.DEG2RAD,
      node * Q.DEG2RAD,
      periapsis * Q.DEG2RAD,
    );
    return { e, p: a * (1 - e) * (1 + e), axes, nu: anomaly * Q.DEG2RAD };
  }
  const { position, velocity } = entry;
  const r = V.length(position);
  const h = V.cross(position, velocity);
  const length = V.length(h);
  if (!(r > 0 &&
    length > 0 &&
    Number.isFinite(r) &&
    Number.isFinite(length)))
    return null;
  const normal = V.scale(h, 1 / length), radial = V.scale(position, 1 / r);
  const eccentric = V.subtract(V.scale(V.cross(velocity, h), 1 / mu), radial);
  const magnitude = V.length(eccentric);
  // Match poliastro's rv2coe singularity classification for state inputs.
  if (Math.abs(magnitude - 1) < 1e-8) return null;
  const e = magnitude < 1e-8 ? 0 : magnitude;
  const periapsis = e === 0 ? radial : V.scale(eccentric, 1 / e);
  const quadrature = V.cross(normal, periapsis);
  return {
    p: length / mu * length,
    e,
    axes: { normal, periapsis, quadrature },
    nu: e === 0
      ? 0
      : Math.atan2(V.dot(radial, quadrature), V.dot(radial, periapsis)),
  };
}
