import type { IGeneralJerkProfile } from "./IGeneralJerkProfile";
import type { IPathSample } from "./IPathSample";

/**
 * Sample a certified 7-phase general jerk profile at local second `time`.
 *
 * Adapted from pantor/ruckig@14c9814ff0 include/ruckig/profile.hpp:210-224 (MIT).
 * Clamps outside `[0, duration]` to the exact initial or final boundary state.
 */
export function readGeneralJerkMove(
  profile: IGeneralJerkProfile,
  time: number,
): IPathSample {
  if (time <= 0)
    return { position: profile.p[0], velocity: profile.v[0], acceleration: profile.a[0] };
  if (time >= profile.duration)
    return { position: profile.pf, velocity: profile.vf, acceleration: profile.af };

  let phase = 0;
  while (phase < 6 && time > profile.tSum[phase]!) ++phase;
  const start = phase === 0 ? 0 : profile.tSum[phase - 1]!;
  const dt = time - start;
  const p0 = profile.p[phase]!;
  const v0 = profile.v[phase]!;
  const a0 = profile.a[phase]!;
  const j0 = profile.j[phase]!;

  return {
    position: p0 + dt * (v0 + dt * (a0 / 2 + (dt * j0) / 6)),
    velocity: v0 + dt * (a0 + (dt * j0) / 2),
    acceleration: a0 + dt * j0,
  };
}
