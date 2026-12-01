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
 * A part kept to the seconds `from` to `to` of its motion: each windowed datum, a
 * track, contact, claim, limit, weapon or force, is clipped to them and dropped
 * where nothing of it is left; each instant, an event, cue or launch, is kept
 * where it falls inside them; each take, a hold, wear or mount, is kept where
 * it begins before `to`, since it lasts until the motion releases it. Curves
 * are kept whole, read only inside their track's window. Use it to let a
 * cyclic or longer part write only its phase.
 */
export function windowHumanPart(
  part: IAutoMovieMotionHumanPreparedPart,
  { from, to, duration }: IHumanWindow,
): IAutoMovieMotionHumanPreparedPart {
  return {
    ...part,
    tracks: clipHumanSpans(part.tracks, from, to),
    events: part.events.filter(
      (event: IAutoMovieMotionEvent): boolean =>
        event.share * duration >= from && event.share * duration <= to,
    ),
    contacts: clipHumanSpans(part.contacts, from / duration, to / duration),
    claims: clipHumanSpans(part.claims, from, to),
    holds: part.holds.filter(
      (hold: IAutoMovieMotionHumanPreparedHold): boolean =>
        hold.from * duration < to,
    ),
    wears: part.wears.filter(
      (wear: IAutoMovieMotionPropWear): boolean => wear.from * duration < to,
    ),
    mounts: part.mounts.filter(
      (mount: IAutoMovieMotionPropMount): boolean => mount.from * duration < to,
    ),
    launches: part.launches.filter(
      (launch: IAutoMovieMotionPropLaunch): boolean =>
        launch.seconds >= from && launch.seconds <= to,
    ),
    cues: part.cues.filter(
      (cue: IAutoMovieMotionHumanAuthoring.ICue): boolean =>
        cue.seconds >= from && cue.seconds <= to,
    ),
    limits: clipHumanSpans(part.limits, from, to),
    weapons: clipHumanSpans(part.weapons, from, to),
    forces: clipHumanSpans(part.forces, from, to),
  };
}
