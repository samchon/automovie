import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";

/**
 * Place a two-link leg about the fixed ankle and differentiate with
 * respect to progress. The quadratic correction vanishes at both ends.
 */
export function plantedLeg(
  thigh: number, calf: number, knee: number, shank: number, shift: number, bendDeg: number, u: number,
) {
  const height = thigh + calf;
  const z = shift * u;
  const tilt = Math.asin(z / height) / Q.DEG2RAD + bendDeg * u * (1 - u);
  const angularRate = shift / Math.sqrt((height - z) * (height + z)) +
    bendDeg * (1 -
    2 * u) * Q.DEG2RAD;
  const s = (shank * u + tilt) * Q.DEG2RAD;
  const t = knee * u * Q.DEG2RAD - s;
  const ds = shank * Q.DEG2RAD + angularRate;
  const dt = knee * Q.DEG2RAD - ds;
  const sy = calf * Math.cos(s), sz = calf * Math.sin(s);
  const ty = thigh * Math.cos(t), tz = thigh * Math.sin(t);
  return {
    tilt,
    dy: (sy - calf) + (ty - thigh),
    dz: sz - tz,
    vy: -dt * tz - ds * sz,
    vz: ds * sy - dt * ty,
    ds,
  };
}
