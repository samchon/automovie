import type { ISweepMeshRing } from "./ISweepMeshRing";

/** Measure the distance between two ring points in its section plane. */
export function ringGap(ring: ISweepMeshRing, a: number, b: number): number {
  return Math.hypot(
    ring.plan.points[b]!.x - ring.plan.points[a]!.x,
    ring.plan.points[b]!.y - ring.plan.points[a]!.y,
  );
}
