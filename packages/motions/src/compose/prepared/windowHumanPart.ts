import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanForceSustainedInput,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedHold,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanPreparedWeapon,
  IAutoMovieMotionPropLaunch,
  IAutoMovieMotionPropMount,
  IAutoMovieMotionPropWear,
  IAutoMovieMotionSlot,
} from "@automovie/interface";

/*
 * A part kept to the action seconds `from` to `to`: each windowed datum, a
 * track, contact, claim, weapon or force, is clipped to them and dropped
 * where nothing of it is left; each instant, an event, cue or launch, is kept
 * where it falls inside them; each take, a hold, wear or mount, is kept where
 * it begins before `to`, since it lasts until the motion releases it. Curves
 * are kept whole, read only inside their track's window. Use it to let a
 * cyclic or longer part write only its phase.
 */
export function windowHumanPart(
  part: IAutoMovieMotionHumanPreparedPart,
  props: windowHumanPart.IProps,
): IAutoMovieMotionHumanPreparedPart {
  const { from, to } = props;

  function inside(seconds: number): boolean {
    return seconds >= from && seconds <= to;
  }

  function overlaps(span: { from: number; to: number }): boolean {
    return span.from < to && span.to > from;
  }

  function clipped<Span extends { from: number; to: number }>(
    span: Span,
  ): Span {
    return {
      ...span,
      from: Math.max(span.from, from),
      to: Math.min(span.to, to),
    };
  }

  return {
    ...part,
    tracks: part.tracks
      .filter(overlaps)
      .map(
        (
          track: IAutoMovieMotionHumanPreparedTrack,
        ): IAutoMovieMotionHumanPreparedTrack => clipped(track),
      ),
    events: part.events.filter((event: IAutoMovieMotionEvent): boolean =>
      inside(event.share * props.duration),
    ),
    contacts: part.contacts
      .filter(overlaps)
      .map(
        (
          contact: IAutoMovieMotionHumanPreparedContact,
        ): IAutoMovieMotionHumanPreparedContact => clipped(contact),
      ),
    claims: part.claims
      .filter(overlaps)
      .map(
        (claim: IAutoMovieMotionSlot.IClaim): IAutoMovieMotionSlot.IClaim =>
          clipped(claim),
      ),
    holds: part.holds.filter(
      (hold: IAutoMovieMotionHumanPreparedHold): boolean => hold.from < to,
    ),
    wears: part.wears.filter(
      (wear: IAutoMovieMotionPropWear): boolean => wear.from < to,
    ),
    mounts: part.mounts.filter(
      (mount: IAutoMovieMotionPropMount): boolean => mount.from < to,
    ),
    launches: part.launches.filter(
      (launch: IAutoMovieMotionPropLaunch): boolean => inside(launch.seconds),
    ),
    cues: part.cues.filter(
      (cue: IAutoMovieMotionHumanAuthoring.ICue): boolean =>
        inside(cue.seconds),
    ),
    limits: part.limits.filter(overlaps).map(clipped),
    weapons: part.weapons
      .filter(overlaps)
      .map(
        (
          weapon: IAutoMovieMotionHumanPreparedWeapon,
        ): IAutoMovieMotionHumanPreparedWeapon => clipped(weapon),
      ),
    forces: part.forces
      .filter(overlaps)
      .map(
        (
          force: IAutoMovieMotionHumanForceSustainedInput,
        ): IAutoMovieMotionHumanForceSustainedInput => clipped(force),
      ),
  };
}
export namespace windowHumanPart {
  /* The window kept. */
  export interface IProps {
    /* The first action second kept. */
    from: number;

    /* The last action second kept, after `from`. */
    to: number;

    /* The duration of the motion its event shares are of, seconds. */
    duration: number;
  }
}
