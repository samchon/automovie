import type { IAutoMoviePhysicalSegmentState as State } from "@automovie/interface";

export function segmentComponents(state: State): number[] {
  const { position: p, rotation: q, velocity: v, angularVelocity: w } = state;
  return [p.x, p.y, p.z, q.x, q.y, q.z, q.w, v.x, v.y, v.z, w.x, w.y, w.z];
}
