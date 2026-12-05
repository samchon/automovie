import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";

/**
 * Samples every `step` seconds from `from` and at `to`, each placed by its
 * fraction of the window.
 */
export function sampledManoeuvre(
  from: number,
  to: number,
  step: number,
  at: (u: number) => IAutoMovieVector3,
): AutoMovieArchetypeTrajectory.ISample[] {
  const samples: AutoMovieArchetypeTrajectory.ISample[] = [];
  function push(seconds: number): void {
    const point: IAutoMovieVector3 = at((seconds - from) / (to - from));
    samples.push({ time: seconds, x: point.x, y: point.y, z: point.z });
  }
  for (let k: number = 0; from + k * step < to; ++k) push(from + k * step);
  push(to);
  return samples;
}
