import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { stagedFinding } from "../staged-motion/stagedFinding";
import type { ITimingTrack } from "./ITimingTrack";
import { findBend } from "./findBend";
import { findStand } from "./findStand";
import { isOneLength } from "./isOneLength";
import { refusePath } from "./refusePath";
import { sayLimit } from "./sayLimit";
import { timingTracks } from "./timingTracks";

/**
 * Every curve with the limits that can be kept on it, and what is told of the others.
 *
 * Where a place may stand while its parameter goes on, its limits bound nothing, so it is
 * left out. Where the bend of a curve jumps, no change of its acceleration is bounded, so
 * that limit alone is left out.
 *
 * @param keyed Whether marks decide the pace, whatever it states.
 */
export function boundTracks(
  props: Pick<AutoMovieKinematicsPathTiming.IProps, "along" | "pace" | "rests">,
  keyed: boolean,
): { readonly tracks: readonly ITimingTrack[]; readonly told: readonly ReturnType<typeof stagedFinding>[] } {
  const told: ReturnType<typeof stagedFinding>[] = [];
  const moving: readonly ITimingTrack[] = timingTracks(props).filter((
    track: ITimingTrack,
  ): boolean => {
    const stand: number | null = findStand(track);
    if (stand === null) return true;
    told.push(...refusePath({
      kind: "undecided",
      value: stand,
      expected: "A way that goes on wherever its parameter does",
      reason: `Near parameter ${Number(stand.toPrecision(6))} curve ${track.index} may stand still while its parameter goes on. Its limits bound nothing there, so the way is timed without them.`,
      fix: "Lay the way over its own length and state the rest.",
    }).errors);
    return false;
  });
  // Only jerk needs a check for a jump in curvature. With one length its own law decides jerk.
  if (moving.every(({ jerk }) => jerk === Infinity) ||
    (props.pace.type === "fastest" && !keyed && isOneLength(moving, 0, 1)))
    return { tracks: moving, told };
  const tracks: readonly ITimingTrack[] = moving
    .map((track: ITimingTrack): ITimingTrack => {
      const { index, jerk }: ITimingTrack = track;
      const bend: number | null = jerk === Infinity ? null : findBend(track, props.rests);
      if (bend === null) return track;
      told.push(...refusePath({
        kind: "conflict",
        value: bend,
        expected: `A bend without a jump, or no limit for ${sayLimit(props.along, index, "jerk")}`,
        reason: `The bend of curve ${index} jumps at parameter ${Number(bend.toPrecision(6))}, so its acceleration jumps there at any speed and no change of it is bounded. The way is timed without this limit.`,
        fix: "Leave out the limit, let the way rest there, or lay the curve without the jump.",
      }).errors);
      return { ...track, jerk: Infinity };
    })
    .filter(({ speed, gain, braking, jerk }: ITimingTrack): boolean => Math.min(speed, gain, braking, jerk) < Infinity);
  return { tracks, told };
}
