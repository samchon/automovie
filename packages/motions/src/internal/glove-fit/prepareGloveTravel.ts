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
  tracks: readonly IAutoMovieMotionHumanPreparedJoint[],
): (bone: AutoMovieHumanoidBone, start: number, end: number) => IHumanTravel {
  type Read = (start: number, end: number) => IHumanTravel;
  const fixed: IHumanTravel = { place: 0, turn: 0 };
  if (tracks.length === 0) return (): IHumanTravel => fixed;
  const groups: Map<AutoMovieHumanoidBone, IAutoMovieMotionHumanPreparedJoint[]> = new Map();
  for (const track of tracks) {
    const group: IAutoMovieMotionHumanPreparedJoint[] | undefined = groups.get(track.bone);
    if (group === undefined) groups.set(track.bone, [track]);
    else group.push(track);
  }
  const readers: Map<AutoMovieHumanoidBone, Read> = new Map();
  function bind(bone: AutoMovieHumanoidBone): Read {
    const existing: Read | undefined = readers.get(bone);
    if (existing !== undefined) return existing;
    const own: IAutoMovieBone = body.bones[AutoMovieCoreBoneIndex[bone]]!;
    const parent: Read | undefined = own.parent === null ? undefined : bind(own.parent);
    const lever: number = AutoMovieCoreVector3.length(own.rest.translation);
    const group: IAutoMovieMotionHumanPreparedJoint[] | undefined = groups.get(bone);
    const joint: ReturnType<typeof prepareTravelHumanJoint> | undefined =
      group === undefined ? undefined : prepareTravelHumanJoint(group, bone);
    let from: number;
    let until: number;
    let previous: IHumanTravel | undefined;
    const read: Read = (start: number, end: number): IHumanTravel => {
      if (previous !== undefined && Object.is(from, start) && Object.is(until, end))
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
  return (bone: AutoMovieHumanoidBone, start: number, end: number): IHumanTravel =>
    bind(bone)(start, end);
}
