import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { HUMAN_POSTURE_LIMBS } from "../../body-kinematics/HUMAN_POSTURE_LIMBS";
import type { IWarpHeldLimb } from "./IWarpHeldLimb";

/**
 * List the limbs that a root warp must carry along.
 *
 * A limb held at a place in the world would stay behind when the root moves.
 * One held in a live input or on a bone follows by itself. One that bears or is
 * planted as the window opens keeps its contact and is not carried.
 *
 * @param parts The parts beneath the warp.
 * @param start The second the warp opens.
 * @param end The second the action ends.
 */
export function prepareWarpHeldLimbs(
  parts: readonly IAutoMovieMotionHumanPreparedPart[],
  start: number,
  end: number,
): IWarpHeldLimb[] {
  const bearing: ReadonlySet<IAutoMovieMotionHumanPreparedContact["part"]> =
    new Set(
      parts.flatMap(
        ({ contacts }: IAutoMovieMotionHumanPreparedPart) => contacts,
      ).filter(
        (contact: IAutoMovieMotionHumanPreparedContact): boolean =>
          contact.kind !== "grip" &&
          contact.kind !== "strike" &&
          contact.start <= start / end &&
          start / end < contact.end,
      ).map(({ part }: IAutoMovieMotionHumanPreparedContact) => part),
    );
  function pinned(limb: AutoMovieHumanLimb): boolean {
    const side: "left" | "right" = limb.startsWith("left") ? "left" : "right";
    return limb.endsWith("Arm")
      ? bearing.has(`${side}Hand`) || bearing.has(`${side}LowerArm`)
      : bearing.has(`${side}Foot`) || bearing.has(`${side}LowerLeg`);
  }
  function limbsOf(
    track: IAutoMovieMotionHumanPreparedTrack,
  ): readonly AutoMovieHumanLimb[] {
    if (track.type === "limb")
      return track.input === undefined && track.on === undefined
        ? [track.limb]
        : [];
    if (track.type !== "posture") return [];
    const goals: IAutoMovieMotionHumanPosture["limbs"] = track.read(
      Math.max(start, track.start),
    ).limbs;
    return HUMAN_POSTURE_LIMBS.filter(
      (limb: AutoMovieHumanLimb): boolean =>
        track.channels.includes(limb) &&
        goals[limb] !== undefined &&
        goals[limb].on === undefined,
    );
  }
  return parts
    .flatMap(({ tracks }: IAutoMovieMotionHumanPreparedPart) => tracks)
    .filter(
      (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
        track.start < end && start < track.end,
    )
    .flatMap((track: IAutoMovieMotionHumanPreparedTrack): IWarpHeldLimb[] =>
      limbsOf(track)
        .filter((limb: AutoMovieHumanLimb): boolean => !pinned(limb))
        .map((limb: AutoMovieHumanLimb): IWarpHeldLimb => ({
          limb,
          start: Math.max(start, track.start),
          end: Math.min(end, track.end),
        })),
    );
}
