import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedJoint,
} from "@automovie/interface";

import type { IHumanTravel } from "../prepared-motion-travel/IHumanTravel";
import { prepareTravelHumanJoint } from "../prepared-motion-travel/prepareTravelHumanJoint";

/**
 * A named stall has a stationary root and joint tracks only. Apply the
 * prepareTravelHumanBone recurrence once per ancestor and span, retaining
 * the same parent-first arithmetic even when several fingers share a wrist.
 */
export function prepareGloveTravel(
  body: IAutoMovieMotionHumanBody,
  fingers: readonly IAutoMovieMotionHumanPreparedJoint[],
): (arm: readonly IAutoMovieMotionHumanPreparedJoint[]) => Travel {
  const digits: Map<AutoMovieHumanoidBone, IGroup> = groupByBone(fingers);
  return (arm: readonly IAutoMovieMotionHumanPreparedJoint[]): Travel =>
    prepareAngle(body, digits, groupByBone(arm));
}

type Travel = (
  bone: AutoMovieHumanoidBone,
  start: number,
  end: number,
) => IHumanTravel;

interface IGroup {
  readonly tracks: IAutoMovieMotionHumanPreparedJoint[];
  turn?: ReturnType<typeof prepareTravelHumanJoint>;
}

function groupByBone(
  tracks: readonly IAutoMovieMotionHumanPreparedJoint[],
): Map<AutoMovieHumanoidBone, IGroup> {
  const groups: Map<AutoMovieHumanoidBone, IGroup> = new Map();
  for (const track of tracks) {
    const group: IGroup | undefined = groups.get(track.bone);
    if (group === undefined) groups.set(track.bone, { tracks: [track] });
    else group.tracks.push(track);
  }
  return groups;
}

function prepareAngle(
  body: IAutoMovieMotionHumanBody,
  digits: ReadonlyMap<AutoMovieHumanoidBone, IGroup>,
  arm: ReadonlyMap<AutoMovieHumanoidBone, IGroup>,
): Travel {
  type Read = (start: number, end: number) => IHumanTravel;
  const fixed: IHumanTravel = { place: 0, turn: 0 };
  if (digits.size === 0 && arm.size === 0) return (): IHumanTravel => fixed;
  const readers: Map<AutoMovieHumanoidBone, Read> = new Map();
  function bind(bone: AutoMovieHumanoidBone): Read {
    const existing: Read | undefined = readers.get(bone);
    if (existing !== undefined) return existing;
    const own: IAutoMovieBone = body.bones[AutoMovieCoreBoneIndex[bone]]!;
    const parent: Read | undefined = own.parent === null
      ? undefined
      : bind(own.parent);
    const lever: number = AutoMovieCoreVector3.length(own.rest.translation);
    const direct: IGroup | undefined = arm.get(bone);
    const finger: IGroup | undefined = digits.get(bone);
    // If the two layers target one bone, keep the original summation order.
    const group: IGroup | undefined = direct !== undefined && finger !== undefined
      ? { tracks: [...direct.tracks, ...finger.tracks] }
      : (direct ?? finger);
    const joint: ReturnType<typeof prepareTravelHumanJoint> | undefined =
      group === undefined
        ? undefined
        : (group.turn ??= prepareTravelHumanJoint(group.tracks, bone));
    let from: number;
    let until: number;
    let previous: IHumanTravel | undefined;
    const read: Read = (start: number, end: number): IHumanTravel => {
      if (
        previous !== undefined &&
        Object.is(from, start) &&
        Object.is(until, end)
      )
        return previous;
      const carried: IHumanTravel = parent?.(start, end) ?? fixed;
      const turn: number = joint?.(start, end) ?? 0;
      from = start;
      until = end;
      previous = {
        place: carried.place + carried.turn * lever,
        turn: carried.turn + turn,
      };
      return previous;
    };
    readers.set(bone, read);
    return read;
  }
  return (
    bone: AutoMovieHumanoidBone,
    start: number,
    end: number,
  ): IHumanTravel =>
    bind(bone)(start, end);
}
