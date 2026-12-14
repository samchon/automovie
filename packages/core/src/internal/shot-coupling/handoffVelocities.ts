import { IAutoMovieClip, IAutoMovieTrack } from "@automovie/interface";

import type { IHandoffVelocities } from "./IHandoffVelocities";
import { keyStepVelocity } from "./keyStepVelocity";

/**
 * The child's velocity at both ends of one baked follow: the first and last key
 * steps of its translation track.
 *
 * compileAttach keys the follow linearly, so each step's displacement over its
 * span is exactly the clip's velocity inside it. The first step is the hand's
 * motion as it takes the child, which stood still until then; the last is the
 * motion the child leaves the hand with. compileAttach always emits both ends,
 * but a follow of zero duration keys them at one second and has no velocity.
 */
export function handoffVelocities(baked: IAutoMovieClip): IHandoffVelocities {
  const track: IAutoMovieTrack = baked.tracks.find(
    (candidate: IAutoMovieTrack): boolean =>
      candidate.channel.kind === "node" &&
      candidate.channel.path === "translation",
  )!;
  const last: number = track.times.length - 1;
  if (track.times[last] === track.times[0]) return {};
  return {
    grab: keyStepVelocity(track, 0),
    release: keyStepVelocity(track, last - 1),
  };
}
