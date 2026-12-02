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

import type { IHumanRetiming } from "./IHumanRetiming";
import { admitHumanRetiming } from "./admitHumanRetiming";
import { retimeHumanCurve } from "./retimeHumanCurve";
import { retimeHumanLaunch } from "./retimeHumanLaunch";
import { prepareRetimeHumanShare } from "./retimeHumanShare";
import { retimeHumanSpan } from "./retimeHumanSpan";
import { retimeHumanTrack } from "./retimeHumanTrack";

/*
 * A part moved and scaled in time by its data alone: every second `t` of it
 * becomes `offset + scale t`, each curve and each weapon's speed reads its
 * rates divided by `scale`, and what it states as a share of the `from`-second
 * motion it was prepared in becomes a share of the `to`-second motion it now
 * lies in. Use it to place a part prepared from zero at its phase, or to play a
 * cycle at another pace.
 *
 * No open-source builder retimes a whole part, so this map of each time field is
 * the repository's own; a curve's segments follow by the chain rule
 * (`retimeHumanCurve`), as Godot scales an animation's play speed.
 */
export function retimeHumanPart(
  part: IAutoMovieMotionHumanPreparedPart,
  retiming: IHumanRetiming,
): IAutoMovieMotionHumanPreparedPart {
  admitHumanRetiming(part, retiming);
  const { offset, scale }: IHumanRetiming = retiming;
  const retimeShare: (ratio: number) => number =
    prepareRetimeHumanShare(retiming);
  return {
    ...part,
    tracks: part.tracks.map(
      (
        track: IAutoMovieMotionHumanPreparedTrack,
      ): IAutoMovieMotionHumanPreparedTrack => retimeHumanTrack(track, retiming),
    ),
    events: part.events.map(
      (event: IAutoMovieMotionEvent): IAutoMovieMotionEvent => ({
        ...event,
        ratio: retimeShare(event.ratio),
      }),
    ),
    contacts: part.contacts.map(
      (
        contact: IAutoMovieMotionHumanPreparedContact,
      ): IAutoMovieMotionHumanPreparedContact => ({
        ...contact,
        start: retimeShare(contact.start),
        end: retimeShare(contact.end),
      }),
    ),
    claims: part.claims.map(
      (claim: IAutoMovieMotionSlot.IClaim): IAutoMovieMotionSlot.IClaim =>
        retimeHumanSpan(claim, retiming),
    ),
    holds: part.holds.map(
      (
        hold: IAutoMovieMotionHumanPreparedHold,
      ): IAutoMovieMotionHumanPreparedHold => ({
        ...hold,
        start: retimeShare(hold.start),
        ...(hold.caught === undefined
          ? {}
          : {
              caught: {
                ...hold.caught,
                launch: retimeHumanLaunch(hold.caught.launch, offset),
              },
            }),
      }),
    ),
    wears: part.wears.map(
      (wear: IAutoMovieMotionPropWear): IAutoMovieMotionPropWear => ({
        ...wear,
        start: retimeShare(wear.start),
      }),
    ),
    mounts: part.mounts.map(
      (mount: IAutoMovieMotionPropMount): IAutoMovieMotionPropMount => ({
        ...mount,
        start: retimeShare(mount.start),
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
    launches: part.launches.map(
      (launch: IAutoMovieMotionPropLaunch): IAutoMovieMotionPropLaunch =>
        retimeHumanLaunch(launch, offset),
    ),
    cues: part.cues.map(
      (
        cue: IAutoMovieMotionHumanAuthoring.ICue,
      ): IAutoMovieMotionHumanAuthoring.ICue => ({
        ...cue,
        time: offset + scale * cue.time,
      }),
    ),
    limits: part.limits.map(
      (
        limit: IAutoMovieMotionHumanAuthoring.ILimit,
      ): IAutoMovieMotionHumanAuthoring.ILimit =>
        retimeHumanSpan(limit, retiming),
    ),
    weapons: part.weapons.map(
      (
        weapon: IAutoMovieMotionHumanPreparedWeapon,
      ): IAutoMovieMotionHumanPreparedWeapon => ({
        ...retimeHumanSpan(weapon, retiming),
        speed: weapon.speed / scale,
      }),
    ),
    forces: part.forces.map(
      (
        force: IAutoMovieMotionHumanForceSustainedInput,
      ): IAutoMovieMotionHumanForceSustainedInput =>
        retimeHumanSpan(force, retiming),
    ),
  };
}
