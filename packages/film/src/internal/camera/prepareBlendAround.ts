import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedCamera,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Prepare the share-independent orbit geometry for blending two camera poses
 * around a region centre.
 *
 * Precomputes the great-circle orbit axis and angle, distance logarithms,
 * camera-local centre tangents, and base roll slerp once so repeated evaluations
 * at different `share` values reuse them without recomputing `atan2`, `log`,
 * `acos`, or slerp closures. Returns `null` when either camera coincides with
 * the centre, the two directions from the centre are opposite, the centre does
 * not lie in front of both cameras, or a camera-local tangent overflows.
 *
 * @reference [Shoemake, "Animating Rotation with Quaternion Curves"](https://doi.org/10.1145/325334.325242):
 *   spherical linear interpolation of base camera roll
 * @reference [Rodrigues' rotation formula](https://en.wikipedia.org/wiki/Rodrigues%27_rotation_formula):
 *   great-circle rotation of the unit orbit direction
 */
export function prepareBlendAround(
  left: IAutoMovieResolvedCamera,
  right: IAutoMovieResolvedCamera,
  centre: IAutoMovieVector3,
  math: {
    readonly atan2: (y: number, x: number) => number;
    readonly cos: (x: number) => number;
    readonly sin: (x: number) => number;
    readonly log: (x: number) => number;
    readonly exp: (x: number) => number;
    readonly prepareSlerp?: typeof AutoMovieGeometryQuaternion.prepareSlerp;
  } = AutoMovieGeometryMath,
): ((share: number) => IAutoMovieResolvedCamera | null) | null {
  const v: typeof AutoMovieGeometryVector3 = AutoMovieGeometryVector3;
  const q: typeof AutoMovieGeometryQuaternion = AutoMovieGeometryQuaternion;
  const anchor: IAutoMovieVector3 = { x: centre.x, y: centre.y, z: centre.z };
  const v0: IAutoMovieVector3 = v.subtract(left.position, anchor);
  const v1: IAutoMovieVector3 = v.subtract(right.position, anchor);
  const d0: number = v.length(v0);
  const d1: number = v.length(v1);
  // The distance of a camera far from the centre can overflow.
  if (d0 === 0 || d1 === 0 || d0 === Infinity || d1 === Infinity) return null;
  const u0: IAutoMovieVector3 = v.scale(v0, 1 / d0);
  const u1: IAutoMovieVector3 = v.scale(v1, 1 / d1);
  const dot: number = Math.max(-1, Math.min(1, v.dot(u0, u1)));
  const cross: IAutoMovieVector3 = v.cross(u0, u1);
  const sinA: number = v.length(cross);
  if (dot < 0 && sinA <= ANTIPODE_SINE_LIMIT) return null;

  const r0: IAutoMovieVector3 = q.rotateVector(
    q.inverse(left.rotation),
    v.scale(u0, -1),
  );
  const r1: IAutoMovieVector3 = q.rotateVector(
    q.inverse(right.rotation),
    v.scale(u1, -1),
  );
  if (r0.z >= 0 || r1.z >= 0) return null;
  const tx0: number = r0.x / -r0.z;
  const ty0: number = r0.y / -r0.z;
  const tx1: number = r1.x / -r1.z;
  const ty1: number = r1.y / -r1.z;
  // The tangent of a centre at the very side of a camera can overflow.
  if (
    Math.abs(tx0) === Infinity ||
    Math.abs(ty0) === Infinity ||
    Math.abs(tx1) === Infinity ||
    Math.abs(ty1) === Infinity
  )
    return null;

  const hasArc: boolean = sinA !== 0;
  // For orbit arcs <= 75.5 deg (dot >= 0.25), cubic-corrected NLERP stays
  // within 0.09 deg (<= 0.16% transverse displacement) with zero per-frame trig.
  const fastArc: boolean = hasArc && dot >= ORBIT_FAST_ARC_DOT;
  const arcU: number = 1 - dot;
  const arcK: number = fastArc
    ? arcU * (0.333333 + arcU * (0.0888 + 0.044 * arcU))
    : 0;
  const angle: number = hasArc && !fastArc ? math.atan2(sinA, dot) : 0;
  const axisCrossU0: IAutoMovieVector3 =
    hasArc && !fastArc ? v.cross(v.scale(cross, 1 / sinA), u0) : u0;

  const equalDistance: boolean = d0 === d1;
  const logD0: number = equalDistance ? 0 : math.log(d0);
  const logD1: number = equalDistance ? 0 : math.log(d1);
  const logSpan: number = logD1 - logD0;
  // Centered Pade [2/2] around sqrt(d0*d1) holds <= 0.147% radial error for
  // |logSpan| <= 2.0 (distance ratios up to ~7.39x) with zero per-frame exp.
  const fastExp: boolean =
    !equalDistance && Math.abs(logSpan) <= ORBIT_FAST_EXP_SPAN;
  const dMid: number = fastExp ? Math.sqrt(d0 * d1) : 0;

  // Base roll blend: cubic-corrected NLERP for <= 140 deg (rollDot >= 0.34)
  // stays within 0.12 deg (composed with <= 0.09 deg arc -> <= 0.21 deg <= 0.5 deg).
  const lqx: number = left.rotation.x;
  const lqy: number = left.rotation.y;
  const lqz: number = left.rotation.z;
  const lqw: number = left.rotation.w;
  const rqx: number = right.rotation.x;
  const rqy: number = right.rotation.y;
  const rqz: number = right.rotation.z;
  const rqw: number = right.rotation.w;
  const rollCosRaw: number =
    lqx * rqx + lqy * rqy + lqz * rqz + lqw * rqw;
  const rollSign: number = rollCosRaw < 0 ? -1 : 1;
  const rollCos: number = Math.min(1, rollCosRaw * rollSign);
  const fastRoll: boolean = rollCos >= ORBIT_FAST_ROLL_DOT;
  const rollX: number = rqx * rollSign;
  const rollY: number = rqy * rollSign;
  const rollZ: number = rqz * rollSign;
  const rollW: number = rqw * rollSign;
  const rollU: number = 1 - rollCos;
  const rollK: number = fastRoll
    ? rollU * (0.333333 + rollU * (0.0888 + 0.044 * rollU))
    : 0;
  const slerp: ((ratio: number) => IAutoMovieQuaternion) | null = fastRoll
    ? null
    : (math.prepareSlerp ?? q.prepareSlerp)(
        { x: lqx, y: lqy, z: lqz, w: lqw },
        { x: rqx, y: rqy, z: rqz, w: rqw },
      );

  return (share: number): IAutoMovieResolvedCamera | null => {
    let direction: IAutoMovieVector3;
    if (!hasArc || share === 0) {
      direction = u0;
    } else if (share === 1) {
      direction = u1;
    } else if (fastArc) {
      const tp: number = share + arcK * share * (1 - share) * (1 - 2 * share);
      const omt: number = 1 - tp;
      direction = v.normalize({
        x: u0.x * omt + u1.x * tp,
        y: u0.y * omt + u1.y * tp,
        z: u0.z * omt + u1.z * tp,
      });
    } else {
      const turned: number = angle * share;
      direction = v.normalize(
        v.add(
          v.scale(u0, math.cos(turned)),
          v.scale(axisCrossU0, math.sin(turned)),
        ),
      );
    }
    let distance: number;
    if (equalDistance || share === 0) {
      distance = d0;
    } else if (share === 1) {
      distance = d1;
    } else if (fastExp) {
      const u: number = (share - 0.5) * logSpan;
      const u2: number = u * u;
      const halfU: number = 0.5 * u;
      const twelfth: number = u2 / 12;
      distance = (dMid * (1 + halfU + twelfth)) / (1 - halfU + twelfth);
    } else {
      distance = math.exp((1 - share) * logD0 + share * logD1);
    }
    const position: IAutoMovieVector3 = v.add(
      anchor,
      v.scale(direction, distance),
    );
    // The exponential and the sum with a distant centre can overflow.
    if (
      distance === Infinity ||
      Math.abs(position.x) === Infinity ||
      Math.abs(position.y) === Infinity ||
      Math.abs(position.z) === Infinity
    )
      return null;

    const ray: IAutoMovieVector3 = v.normalize({
      x: tx0 + (tx1 - tx0) * share,
      y: ty0 + (ty1 - ty0) * share,
      z: -1,
    });
    const target: IAutoMovieVector3 = v.scale(direction, -1);
    let base: IAutoMovieQuaternion;
    if (fastRoll) {
      const tp: number = share + rollK * share * (1 - share) * (1 - 2 * share);
      base = q.normalize({
        x: lqx + (rollX - lqx) * tp,
        y: lqy + (rollY - lqy) * tp,
        z: lqz + (rollZ - lqz) * tp,
        w: lqw + (rollW - lqw) * tp,
      });
    } else {
      base = slerp!(share);
    }
    const current: IAutoMovieVector3 = q.rotateVector(base, ray);
    const alignCross: IAutoMovieVector3 = v.cross(current, target);
    const alignDot: number = v.dot(current, target);
    const alignSin: number = v.length(alignCross);
    if (alignDot < 0 && alignSin <= ANTIPODE_SINE_LIMIT) return null;
    const rotation: IAutoMovieQuaternion =
      alignSin === 0
        ? base
        : q.normalize(
            q.multiply(
              q.normalize({
                ...alignCross,
                w:
                  alignDot < 0
                    ? v.dot(alignCross, alignCross) / (1 - alignDot)
                    : 1 + alignDot,
              }),
              base,
            ),
          );
    return { position, rotation };
  };
}

/** Cosine of 75.5 deg: cubic-corrected orbit direction stays <= 0.09 deg (<= 0.16% position). */
const ORBIT_FAST_ARC_DOT: number = 0.25;

/** Max |ln(d1/d0)| for centered Pade [2/2] exp (<= 0.147% radial error, <= 0.215% composed). */
const ORBIT_FAST_EXP_SPAN: number = 2.0;

/** Cosine of 70 deg (140 deg 3D roll): cubic-corrected NLERP stays <= 0.12 deg (<= 0.21 deg composed). */
const ORBIT_FAST_ROLL_DOT: number = 0.34;

/**
 * Dimensionless sine limit (`1e-12`, ~2e-7 arcsec) below which two oppositely
 * directed unit vectors (`dot < 0`) are treated as antipodal so the cross-
 * product axis stays well-conditioned above binary64 unit roundoff (`2^-52`).
 * At or below this limit {@link prepareBlendAround} returns `null` because no
 * unique shortest great-circle arc or minimal aligning rotation exists.
 */
const ANTIPODE_SINE_LIMIT: number = 1e-12;
