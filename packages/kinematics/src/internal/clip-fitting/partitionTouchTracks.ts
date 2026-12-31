import type { IAutoMovieTrack } from "@automovie/interface";

import type { IClipLink } from "./IClipLink";

/** A single ordered union of the native knots for one pair of ancestor paths. */
export function partitionTouchTracks(links: readonly IClipLink[], active: ReadonlySet<number>, duration: number) {
  const visited = new Set<IAutoMovieTrack>();
  const updates = new Map<number, Map<IAutoMovieTrack, number>>([[0, new Map()], [duration, new Map()]]);
  const steps = new Map<number, IAutoMovieTrack[]>();
  for (const [i, link] of links.entries()) {
    const tracks = active.has(i) ? [link.translation, link.rotation, link.scale] : [link.scale];
    for (const track of tracks) {
      if (!track || visited.has(track)) continue;
      visited.add(track);
      for (const [index, time] of track.times.entries()) {
        if (time > duration) break;
        const start = Math.max(0, time);
        const changes = updates.get(start) ?? new Map<IAutoMovieTrack, number>();
        changes.set(track, index);
        updates.set(start, changes);
        if (time <= 0 || index === 0 || track.interpolation !== "step") continue;
        const at = steps.get(time) ?? [];
        at.push(track);
        steps.set(time, at);
      }
    }
  }
  return { duration, times: [...updates.keys()].sort((a, b) => a - b), updates, steps };
}
