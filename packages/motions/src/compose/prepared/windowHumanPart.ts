import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPreparedHold,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionPropLaunch,
  IAutoMovieMotionPropMount,
  IAutoMovieMotionPropWear,
} from "@automovie/interface";

import type { IHumanWindow } from "./IHumanWindow";
import { clipHumanSpans } from "./clipHumanSpans";

/*
 * A part kept to the seconds `start` to `end` of its motion: each windowed datum, a
 * track, contact, claim, limit, weapon or force, is clipped to them and dropped
 * where nothing of it is left; each instant, an event, cue or launch, is kept
 * where it falls inside them; each take, a hold, wear or mount, is kept where
 * it begins before `end`, since it lasts until the motion releases it. Curves
 * are kept whole, read only inside their track's window. Use it to let a
 * cyclic or longer part write only its phase.
 */
export function windowHumanPart(
  part: IAutoMovieMotionHumanPreparedPart,
  { start, end, duration }: IHumanWindow,
): IAutoMovieMotionHumanPreparedPart {
  return {
    ...part,
    tracks: clipHumanSpans(part.tracks, start, end),
    events: part.events.filter(
      (event: IAutoMovieMotionEvent): boolean =>
        event.ratio * duration >= start && event.ratio * duration <= end,
    ),
    contacts: clipHumanSpans(part.contacts, start / duration, end / duration),
    claims: clipHumanSpans(part.claims, start, end),
    holds: part.holds.filter(
      (hold: IAutoMovieMotionHumanPreparedHold): boolean =>
        hold.start * duration < end,
    ),
    wears: part.wears.filter(
      (wear: IAutoMovieMotionPropWear): boolean => wear.start * duration < end,
    ),
    mounts: part.mounts.filter(
      (mount: IAutoMovieMotionPropMount): boolean => mount.start * duration < end,
    ),
    launches: part.launches.filter(
      (launch: IAutoMovieMotionPropLaunch): boolean =>
        launch.time >= start && launch.time <= end,
    ),
    cues: part.cues.filter(
      (cue: IAutoMovieMotionHumanAuthoring.ICue): boolean =>
        cue.time >= start && cue.time <= end,
    ),
    limits: clipHumanSpans(part.limits, start, end),
    weapons: clipHumanSpans(part.weapons, start, end),
    forces: clipHumanSpans(part.forces, start, end),
  };
}
