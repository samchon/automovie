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
        event.share * duration >= start && event.share * duration <= end,
    ),
    contacts: clipHumanSpans(part.contacts, start / duration, end / duration),
    claims: clipHumanSpans(part.claims, start, end),
    holds: part.holds.filter(
      (hold: IAutoMovieMotionHumanPreparedHold): boolean =>
        hold.from * duration < end,
    ),
    wears: part.wears.filter(
      (wear: IAutoMovieMotionPropWear): boolean => wear.from * duration < end,
    ),
    mounts: part.mounts.filter(
      (mount: IAutoMovieMotionPropMount): boolean => mount.from * duration < end,
    ),
    launches: part.launches.filter(
      (launch: IAutoMovieMotionPropLaunch): boolean =>
        launch.seconds >= start && launch.seconds <= end,
    ),
    cues: part.cues.filter(
      (cue: IAutoMovieMotionHumanAuthoring.ICue): boolean =>
        cue.seconds >= start && cue.seconds <= end,
    ),
    limits: clipHumanSpans(part.limits, start, end),
    weapons: clipHumanSpans(part.weapons, start, end),
    forces: clipHumanSpans(part.forces, start, end),
  };
}
