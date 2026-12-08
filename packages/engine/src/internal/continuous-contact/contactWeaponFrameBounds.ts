import type {
  IAutoMovieResolveContactEvents,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Conservative world axis-aligned box enclosing a sphere, capsule, or tapered
 * capsule weapon at one sampled frame, padded outward by IEEE-754 rounding
 * margin so no surface point lies outside the box.
 *
 * @param weapon Weapon radii.
 * @param frame Sampled weapon endpoints.
 * @returns Conservative world bounds.
 */
export function contactWeaponFrameBounds(
  weapon: Pick<IAutoMovieResolveContactEvents.IWeapon, "radius" | "tailRadius">,
  frame: IAutoMovieResolveContactEvents.IWeaponFrame,
): IAutoMovieResolveContactEvents.IBounds {
  const p: IAutoMovieVector3 = frame.position;
  const r0: number = weapon.radius;
  const mx0: number = outwardMargin(p.x, r0);
  const my0: number = outwardMargin(p.y, r0);
  const mz0: number = outwardMargin(p.z, r0);
  if (frame.tail === undefined)
    return {
      min: {
        x: p.x - r0 - mx0,
        y: p.y - r0 - my0,
        z: p.z - r0 - mz0,
      },
      max: {
        x: p.x + r0 + mx0,
        y: p.y + r0 + my0,
        z: p.z + r0 + mz0,
      },
    };
  const q: IAutoMovieVector3 = frame.tail;
  const r1: number = weapon.tailRadius ?? r0;
  const mx1: number = outwardMargin(q.x, r1);
  const my1: number = outwardMargin(q.y, r1);
  const mz1: number = outwardMargin(q.z, r1);
  return {
    min: {
      x: Math.min(p.x - r0 - mx0, q.x - r1 - mx1),
      y: Math.min(p.y - r0 - my0, q.y - r1 - my1),
      z: Math.min(p.z - r0 - mz0, q.z - r1 - mz1),
    },
    max: {
      x: Math.max(p.x + r0 + mx0, q.x + r1 + mx1),
      y: Math.max(p.y + r0 + my0, q.y + r1 + my1),
      z: Math.max(p.z + r0 + mz0, q.z + r1 + mz1),
    },
  };
}

/**
 * Outward rounding margin covering IEEE-754 rounding of `center ± radius`
 * and the subsequent outward shift itself.
 */
function outwardMargin(coordinate: number, radius: number): number {
  return 2 * Number.EPSILON * (Math.abs(coordinate) + radius);
}
