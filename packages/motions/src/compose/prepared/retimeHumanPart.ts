import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanForceSustainedInput,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedDrive,
  IAutoMovieMotionHumanPreparedHold,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanPreparedWeapon,
  IAutoMovieMotionPropLaunch,
  IAutoMovieMotionPropMount,
  IAutoMovieMotionPropWear,
  IAutoMovieMotionSlot,
} from "@automovie/interface";

import { retimeHumanCurve } from "./retimeHumanCurve";

/*
 * A part moved and scaled in time by its data alone: every second `t` of it
 * becomes `offset + scale t`, each curve and each weapon's speed reads its
 * rates divided by `scale`, and each event's share of the `from`-second motion
 * it was prepared in becomes its share of the `to`-second motion it now lies
 * in. Use it to place a part prepared from zero at its phase, or to play a
 * cycle at another pace. No open-source builder retimes a whole part, so
 * this map of each time field is the repository's own; a curve's segments
 * follow by the chain rule (`retimeHumanCurve`).
 *
 * Two kinds of data read time themselves and are refused under a scale other
 * than 1: a launched or caught prop, whose flight falls under gravity, and a
 * force read by a function of seconds. A force read is refused under any
 * move, since its seconds would no longer be the motion's.
 */
export function retimeHumanPart(
  part: IAutoMovieMotionHumanPreparedPart,
  props: retimeHumanPart.IProps,
): IAutoMovieMotionHumanPreparedPart {
  const { offset, scale } = props;
  if (
    scale !== 1 &&
    (part.launches.length !== 0 ||
      part.holds.some(
        (hold: IAutoMovieMotionHumanPreparedHold): boolean =>
          hold.caught !== undefined,
      ))
  )
    throw new Error(
      "a part that launches or catches a prop cannot be scaled in time, since its flight falls under gravity; fix: prepare it at its own pace and only move it",
    );
  if (
    (offset !== 0 || scale !== 1) &&
    part.forces.some(
      (force: IAutoMovieMotionHumanForceSustainedInput): boolean =>
        typeof force.force === "function" ||
        ("type" in force.force && force.force.type === "rule"),
    )
  )
    throw new Error(
      "a force read by a function of seconds cannot be retimed; fix: prepare it at its place",
    );

  function at(seconds: number): number {
    return offset + scale * seconds;
  }

  function base(
    track: IAutoMovieMotionHumanPreparedTrack,
  ): IAutoMovieMotionHumanPreparedTrack.IBase {
    return {
      from: at(track.from),
      to: at(track.to),
      ...(track.weight === undefined
        ? {}
        : { weight: retimeHumanCurve(track.weight, offset, scale) }),
    };
  }

  function retimed(
    track: IAutoMovieMotionHumanPreparedTrack,
  ): IAutoMovieMotionHumanPreparedTrack {
    switch (track.type) {
      case "root":
        return {
          ...track,
          ...base(track),
          position: retimeHumanCurve(track.position, offset, scale),
          rotation: retimeHumanCurve(track.rotation, offset, scale),
        };
      case "joint":
        return {
          ...track,
          ...base(track),
          angles: retimeHumanCurve(track.angles, offset, scale),
        };
      case "limb":
        return {
          ...track,
          ...base(track),
          position: retimeHumanCurve(track.position, offset, scale),
          rotation: retimeHumanCurve(track.rotation, offset, scale),
          swivel: retimeHumanCurve(track.swivel, offset, scale),
          twist: retimeHumanCurve(track.twist, offset, scale),
        };
      case "aim":
        return { ...track, ...base(track) };
    }
  }

  function launched(
    launch: IAutoMovieMotionPropLaunch,
  ): IAutoMovieMotionPropLaunch {
    return {
      ...launch,
      seconds: at(launch.seconds),
      ...(launch.aim === undefined
        ? {}
        : { aim: { ...launch.aim, seconds: at(launch.aim.seconds) } }),
      ...(launch.continues === undefined
        ? {}
        : { continues: launched(launch.continues) }),
    };
  }

  return {
    ...part,
    tracks: part.tracks.map(retimed),
    events: part.events.map(
      (event: IAutoMovieMotionEvent): IAutoMovieMotionEvent => ({
        ...event,
        share: at(event.share * props.from) / props.to,
      }),
    ),
    contacts: part.contacts.map(
      (
        contact: IAutoMovieMotionHumanPreparedContact,
      ): IAutoMovieMotionHumanPreparedContact => ({
        ...contact,
        from: at(contact.from),
        to: at(contact.to),
      }),
    ),
    claims: part.claims.map(
      (claim: IAutoMovieMotionSlot.IClaim): IAutoMovieMotionSlot.IClaim => ({
        ...claim,
        from: at(claim.from),
        to: at(claim.to),
      }),
    ),
    holds: part.holds.map(
      (
        hold: IAutoMovieMotionHumanPreparedHold,
      ): IAutoMovieMotionHumanPreparedHold => ({
        ...hold,
        from: at(hold.from),
        ...(hold.caught === undefined ? {} : { caught: launched(hold.caught) }),
      }),
    ),
    wears: part.wears.map(
      (wear: IAutoMovieMotionPropWear): IAutoMovieMotionPropWear => ({
        ...wear,
        from: at(wear.from),
      }),
    ),
    mounts: part.mounts.map(
      (mount: IAutoMovieMotionPropMount): IAutoMovieMotionPropMount => ({
        ...mount,
        from: at(mount.from),
      }),
    ),
    drives: part.drives.map(
      (
        drive: IAutoMovieMotionHumanPreparedDrive,
      ): IAutoMovieMotionHumanPreparedDrive => ({
        ...drive,
        travel: retimeHumanCurve(drive.travel, offset, scale),
      }),
    ),
    launches: part.launches.map(launched),
    cues: part.cues.map(
      (
        cue: IAutoMovieMotionHumanAuthoring.ICue,
      ): IAutoMovieMotionHumanAuthoring.ICue => ({
        ...cue,
        seconds: at(cue.seconds),
      }),
    ),
    limits: part.limits.map(
      (
        limit: IAutoMovieMotionHumanAuthoring.ILimit,
      ): IAutoMovieMotionHumanAuthoring.ILimit => ({
        ...limit,
        from: at(limit.from),
        to: at(limit.to),
      }),
    ),
    weapons: part.weapons.map(
      (
        weapon: IAutoMovieMotionHumanPreparedWeapon,
      ): IAutoMovieMotionHumanPreparedWeapon => ({
        ...weapon,
        from: at(weapon.from),
        to: at(weapon.to),
        speed: weapon.speed / scale,
      }),
    ),
    forces: part.forces.map(
      (
        force: IAutoMovieMotionHumanForceSustainedInput,
      ): IAutoMovieMotionHumanForceSustainedInput => ({
        ...force,
        from: at(force.from),
        to: at(force.to),
      }),
    ),
  };
}
export namespace retimeHumanPart {
  /* The map of seconds. */
  export interface IProps {
    /* The second the part's zero lands on. */
    offset: number;

    /* Seconds it now takes per second it took, positive. */
    scale: number;

    /* The duration of the motion its event shares are of, seconds. */
    from: number;

    /* The duration of the motion they are now of, seconds. */
    to: number;
  }
}
