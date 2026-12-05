import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPreparedHold,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionPropLaunch,
  IAutoMovieMotionPropMount,
  IAutoMovieMotionPropWear,
} from "@automovie/interface";

import type { IHumanWindow } from "../action-admission/IHumanWindow";
import { clipHumanSpans } from "./clipHumanSpans";

/**
 * A part kept to the seconds `start` to `end` of its motion: each windowed datum, a
 * track, contact, claim, limit, weapon or force, is clipped to them and dropped
 * where nothing of it is left; each instant, an event, cue or launch, is kept
 * where it falls inside them or at the motion's final instant; each take, a
 * hold, wear or mount, is kept where it begins before `end`, since it lasts
 * until the motion releases it. Curves
 * are kept whole, read only inside their track's window. Use it to let a
 * cyclic or longer part write only its phase.
 */
export function windowHumanPart(
  part: IAutoMovieMotionHumanPreparedPart,
  { start, end }: IHumanWindow,
  motionEnd: number,
): IAutoMovieMotionHumanPreparedPart {
  const readsEnd: boolean = end === motionEnd;
  function keeps(t: number): boolean {
    return start <= t && (t < end || (readsEnd && t === end));
  }
  return {
    ...part,
    tracks: clipHumanSpans(part.tracks, start, end),
    events: part.events.filter(
      (event: IAutoMovieMotionEvent): boolean => keeps(event.time),
    ),
    contacts: clipHumanSpans(part.contacts, start / motionEnd, end / motionEnd),
    claims: clipHumanSpans(part.claims, start, end),
    holds: part.holds.filter(
      (hold: IAutoMovieMotionHumanPreparedHold): boolean =>
        hold.start * motionEnd < end,
    ),
    wears: part.wears.filter(
      (wear: IAutoMovieMotionPropWear): boolean => wear.start * motionEnd < end,
    ),
    mounts: part.mounts.filter(
      (mount: IAutoMovieMotionPropMount): boolean => mount.start * motionEnd < end,
    ),
    launches: part.launches.filter(
      (launch: IAutoMovieMotionPropLaunch): boolean => keeps(launch.time),
    ),
    cues: part.cues.filter(
      (cue: IAutoMovieMotionHumanAuthoring.ICue): boolean => keeps(cue.time),
    ),
    limits: clipHumanSpans(part.limits, start, end),
    weapons: clipHumanSpans(part.weapons, start, end),
    forces: clipHumanSpans(part.forces, start, end),
  };
}
