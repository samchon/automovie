import type {
  IAutoMovieCompilerEnvironment, IAutoMovieMotionHumanObstacle, IAutoMovieVector3,
} from "@automovie/interface";

import { add, scale, subtract } from "../vectors/vector3";

// Clip the swept shoulder segment against the separating axes of the convex
// footprint and of the segment. Its length is transverse to the line of travel.
export function firstBlock({
  from, to, need, obstacles,
}: IAutoMovieCompilerEnvironment.IPassage): IAutoMovieMotionHumanObstacle.IBlock | null {
  const travel: IAutoMovieVector3 = subtract(to, from);
  const distance: number = Math.hypot(travel.x, travel.z);
  // Horizontal travel distance between distant endpoints can overflow to Infinity.
  if (need.height <= 0 || need.breadth < 0 || distance === Infinity)
    throw new RangeError("Invalid dimensions or path");
  const forward: IAutoMovieVector3 = distance ? { x: travel.x / distance, y: 0, z: travel.z / distance }
    : { x: 0, y: 0, z: 1 };
  const right: IAutoMovieVector3 = { x: forward.z, y: 0, z: -forward.x };
  let best: IAutoMovieMotionHumanObstacle.IBlock | null = null;
  for (const obstacle of obstacles) {
    const { footprint, bottom, top, subject } = obstacle;
    if (footprint.length < 3 || bottom >= top) throw new RangeError(`Invalid obstacle ${subject}`);
    if (bottom >= need.height || top <= 0) continue;
    let start: number = 0;
    let end: number = distance;
    clip(forward.x, forward.z);
    let winding: number = 0;
    for (const [i, a] of footprint.entries()) {
      const b = footprint[(i + 1) % footprint.length]!;
      const c = footprint[(i + 2) % footprint.length]!;
      const dx: number = b.x - a.x;
      const dz: number = b.z - a.z;
      const turn: number = dx * (c.z - b.z) - dz * (c.x - b.x);
      if (turn * winding < 0) throw new RangeError(`Nonconvex obstacle ${subject}`);
      if (turn) winding = Math.sign(turn);
      clip(-dz, dx);
    }
    if (!winding) throw new RangeError(`Empty footprint ${subject}`);
    if (start > end || (best && best.distance <= start)) continue;
    const at: IAutoMovieVector3 = distance ? add(from, scale(travel, start / distance)) : { ...from };
    let blocked: IAutoMovieMotionHumanObstacle.IBlock | null = { subject, at, distance: start, cause: "solid" };
    for (const opening of obstacle.apertures ?? []) {
      const { across, width, height } = opening;
      if (width <= 0 || height <= 0 || across.y !== 0 ||
        Math.abs(Math.hypot(across.x, across.z) - 1) > 8 * Number.EPSILON)
        throw new RangeError(`Invalid aperture ${opening.id}`);
      const offset: number = (at.x - opening.at.x) * across.x + (at.z - opening.at.z) * across.z;
      const far: number = offset + (end - start) * (forward.x * across.x + forward.z * across.z);
      const has: number = width - 2 * Math.max(Math.abs(offset), Math.abs(far));
      if (has < 0 || opening.at.y > at.y) continue;
      const headroom: number = opening.at.y + height - at.y;
      if (has >= need.breadth && headroom >= need.height) {
        blocked = null;
        break;
      }
      const narrow: boolean = has < need.breadth;
      blocked = { subject, at, distance: start, aperture: opening.id, cause: narrow ? "narrow" : "headroom",
        short: narrow ? { has, needs: need.breadth } : { has: headroom, needs: need.height } };
    }
    if (blocked) best = blocked;

    function clip(x: number, z: number): void {
      let low: number = Infinity;
      let high: number = -Infinity;
      for (const p of footprint) {
        const value: number = (p.x - from.x) * x + (p.z - from.z) * z;
        low = Math.min(low, value);
        high = Math.max(high, value);
      }
      const extent: number = Math.abs(right.x * x + right.z * z) * need.breadth / 2;
      const speed: number = forward.x * x + forward.z * z;
      if (!speed) {
        if (low > extent || high < -extent) end = -Infinity;
        return;
      }
      const a: number = (low - extent) / speed;
      const b: number = (high + extent) / speed;
      start = Math.max(start, Math.min(a, b));
      end = Math.min(end, Math.max(a, b));
    }
  }
  return best;
}
