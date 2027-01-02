import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigLink,
  IAutoMovieStagedSamplePresent,
} from "@automovie/interface";

/**
 * Pure kinematic RMS linear speed of a staged body's links, metres per second.
 *
 * Computes `sqrt((1 / N) * sum(|v_i|^2))` directly from sampled link linear velocities without
 * reading link masses, centres of mass, or inertia tensors. Returns `null` when the sample lacks
 * velocities or the rig has no links.
 */
export function bodySpeed(
  rig: Pick<IAutoMovieResolvedRig, "rig" | "links">,
  sample: Pick<IAutoMovieStagedSamplePresent, "frames" | "velocities">,
  _linksById?: ReadonlyMap<string, IAutoMovieRigLink>,
): number | null {
  const { velocities } = sample;
  const count: number = rig.links.length;
  if (!velocities || count === 0) return null;
  let sumSq: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const at: number = 6 * i;
    const vx: number = velocities[at]!;
    const vy: number = velocities[at + 1]!;
    const vz: number = velocities[at + 2]!;
    sumSq += vx * vx + vy * vy + vz * vz;
  }
  return Math.sqrt(sumSq / count);
}
