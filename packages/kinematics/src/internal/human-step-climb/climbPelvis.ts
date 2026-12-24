import type { prepareClimbFoot } from "./prepareClimbFoot";

// IHMC 4d2cfccb1e23 MovingMidFootZUpGroundFrame.java:47-84 and
// MovingMidFootZUpGroundFrameTest.java:37-137. Begin at the horizontal
// midpoint. Each ankle independently caps hip height by its leg reach.
export function climbPelvis(a: IStation, b: IStation) {
  const z: number = a.z + (b.z - a.z) / 2;
  const dz: number = (a.dz + b.dz) / 2;
  function ceiling(p: IStation) {
    const leg = p.foot.leg;
    const offset: number = leg.fore + (p.z - z);
    const depth: number = leg.depth(offset);
    if (depth >= leg.vertical) return { y: p.y, dy: p.dy };
    return {
      y: p.y + (depth - leg.vertical),
      dy: p.dy - offset / depth * (p.dz - dz),
    };
  }
  const first = ceiling(a);
  const second = ceiling(b);
  const lower: IStation = first.y <= second.y ? a : b;
  const higher: IStation = lower === a ? b : a;
  const { y, dy } = lower === a ? first : second;
  const mid = {
    z,
    y,
    dz,
    dy,
    regular: first.y !== second.y || first.dy === second.dy,
  };

  // A trailing foot on a higher tread can require more dorsiflexion
  // than its joint allows. At the limit its knee is fixed relative to
  // that foot. In the sagittal plane the hip must lie outside the circle
  // about that knee, on the forward-knee branch of the two-link fit.
  const high = higher.foot;
  const kneeZ: number = higher.z + high.leg.fore + high.kneeZ;
  const kneeY: number = higher.y - high.leg.vertical + high.kneeY;
  if (Math.hypot(z - kneeZ, y - kneeY) >= high.thigh) return mid;

  // ik-geo a3a1675e1f01 matlab/+subproblem/sp_3.m:1-27, sp_4.m:26-50
  // and +subproblem_setups/sp_3.m:3-32. Intersect the lower leg's
  // reach circle with the upper thigh circle, taking the uphill hip.
  // Normalize by the reach before squaring. A singular or disjoint
  // intersection gives no correction. The shared limb fit checks the
  // actual three-dimensional joint angles and refuses an excess.
  const leg = lower.foot.leg;
  const radius: number = leg.depth(0);
  const originZ: number = lower.z + leg.fore;
  const originY: number = lower.y - leg.vertical;
  const u: number = (kneeZ - originZ) / radius;
  const v: number = (kneeY - originY) / radius;
  const d: number = Math.hypot(u, v);
  const r: number = high.thigh / radius;
  const along: number = (1 + (d - r) * (d + r)) / (2 * d);
  if (!(Math.abs(along) < 1 && v > 0)) return mid;
  const across: number = Math.sqrt((1 - along) * (1 + along));
  const rz: number = (u * along - v * across) / d;
  const ry: number = (v * along + u * across) / d;
  const forward: number = originZ + radius * rz;
  const height: number = originY + radius * ry;
  if (!(forward < z && height > kneeY)) return mid;

  // Relative velocity is tangent to each circle. Project the motion
  // of the knee onto its radius to get the remaining scalar speed.
  const speed: number = ((rz -
    u) * (higher.dz -
    lower.dz) +
    (ry -
    v) * (higher.dy -
    lower.dy)) /
    (u * ry - v * rz);
  return {
    z: forward,
    y: height,
    dz: lower.dz - speed * ry,
    dy: lower.dy + speed * rz,
    regular: Math.abs(speed) <= Number.MAX_VALUE,
  };
}

interface IStation {
  readonly foot: NonNullable<ReturnType<typeof prepareClimbFoot>["value"]>;
  readonly z: number;
  readonly y: number;
  readonly dz: number;
  readonly dy: number;
}
