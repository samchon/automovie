import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

/**
 * Raise the heel about a sole point until the ankle meets its flexion limit.
 *
 * In the foot frame an untwisted shank leaves the ankle along
 * s = (x, c cos(f), c sin(f)) at flexion f, and the hip lies in the plane of s
 * and (0, -sin(f), cos(f)), the zero-twist condition of footBend. The hip's
 * extent L along s then follows from the thigh and shin alone, and its lateral
 * offset gives x = offset / L. At the limit the knee is fixed in the foot, so
 * the heel rise that keeps the thigh's length is the subproblem
 * A cos(t) + B sin(t) = C of ik-geo a3a1675e1f01 matlab/+subproblem/sp_4.m:26-50.
 * A pitch leaves the lateral offset unchanged and moves only L, which the
 * iteration carries to its fixed point.
 */
export function pitchFoot(
  hip: Vector,
  foot: Frame,
  thigh: number,
  shin: number,
  kept: Vector,
  limit: number,
): Frame {
  const inverse = Q.inverse(foot.rotation);
  const entered: Vector = Q.rotateVector(
    inverse,
    V.subtract(hip, foot.position),
  );
  const side: number = entered.x;
  function extent(squared: number): number {
    return (squared + (shin - thigh) * (shin + thigh)) / (2 * shin);
  }
  let along: number = extent(V.dot(entered, entered));
  const lateral: number = side / along;
  if (!(along > 0 && Math.abs(lateral) < 1)) return foot;
  const lean: number = Math.sqrt(
    Math.max(0, thigh * thigh - (along - shin) * (along - shin)),
  );
  const flexion: number = Math.atan2(entered.z, entered.y) +
    Math.atan2(lean, along * Math.sqrt((1 - lateral) * (1 + lateral)));
  const bound: number = limit * Q.DEG2RAD;
  if (flexion <= bound) return foot;
  // About the ankle itself the leg keeps its length, so the flexion falls by the turn.
  if (kept.x === 0 && kept.y === 0 && kept.z === 0)
    return { ...foot, rotation: Q.multiply(foot.rotation, Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(flexion / Q.DEG2RAD - limit)) };
  const cosine: number = Math.cos(bound), sine: number = Math.sin(bound);
  const h: Vector = V.subtract(entered, kept);
  let rise: number = 0;
  for (let i: number = 0; i < 16; ++i) {
    const x: number = side / along;
    if (!(Math.abs(x) < 1)) return foot;
    const c: number = Math.sqrt((1 - x) * (1 + x));
    const k: Vector = V.subtract(
      { x: shin * x, y: shin * c * cosine, z: shin * c * sine },
      kept,
    );
    const a: number = h.y * k.y + h.z * k.z, b: number = h.z * k.y - h.y * k.z;
    const ratio: number = ((V.dot(h, h) + V.dot(k, k) -
      thigh * thigh) / 2 -
      h.x * k.x) /
      Math.hypot(a, b);
    if (!(Math.abs(ratio) <= 1)) return foot;
    const middle: number = Math.atan2(b, a), spread: number = Math.acos(ratio);
    let next: number | undefined;
    for (const root of [middle - spread, middle + spread]) {
      const angle: number = Math.atan2(Math.sin(root), Math.cos(root));
      // The knee bends forward only while the hip stays behind the shank.
      const y: number = h.y * Math.cos(angle) + h.z * Math.sin(angle) - k.y;
      const z: number = h.z * Math.cos(angle) - h.y * Math.sin(angle) - k.z;
      if (
        angle > 0 &&
        z * cosine - y * sine <= 0 &&
        (next === undefined ||
        angle < next)
      )
        next = angle;
    }
    if (next === undefined) return foot;
    const settled: boolean = Math.abs(next - rise) <= 8 * Number.EPSILON;
    rise = next;
    if (settled) break;
    const y: number = h.y * Math.cos(rise) + h.z * Math.sin(rise) + kept.y;
    const z: number = h.z * Math.cos(rise) - h.y * Math.sin(rise) + kept.z;
    along = extent(side * side + y * y + z * z);
  }
  const rotation = Q.multiply(
    foot.rotation,
    Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(rise / Q.DEG2RAD),
  );
  return {
    rotation,
    position: V.add(
      foot.position,
      V.subtract(
        Q.rotateVector(foot.rotation, kept),
        Q.rotateVector(rotation, kept),
      ),
    ),
  };
}
