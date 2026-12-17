import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreMotionSampling,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareReadHumanLimbSeed } from "../body-kinematics/prepareReadHumanLimbSeed";

/**
 * Keep an external grip through an inertial offset. The incoming track has
 * already read the prop and chosen a legal roll about the handle. Preserve
 * that displayed socket and branch without sampling the prop a second time.
 */
export function prepareGripPlants(
  body: IAutoMovieMotionHumanBody,
  motion: IAutoMovieMotionHumanPrepared,
  offset: number,
): ((
  side: AutoMovieHumanSide,
  t: number,
  pose: IAutoMoviePose,
) => IAutoMovieHumanLimbGoal | undefined) | undefined {
  type Read = (
    t: number,
    pose: IAutoMoviePose,
  ) => IAutoMovieHumanLimbGoal | undefined;
  function prepare(side: AutoMovieHumanSide): Read | undefined {
    const hand = `${side}Hand` as const;
    const lower = `${side}LowerArm` as const;
    const limb = `${side}Arm` as const;
    const tracks: IAutoMovieMotionHumanPreparedLimb[] = motion.tracks.filter(
      (track): track is IAutoMovieMotionHumanPreparedLimb =>
        track.type === "limb" && track.limb === limb && track.input !== undefined &&
        track.pivot !== undefined,
    );
    if (tracks.length === 0) return undefined;
    const active: ((t: number) => IAutoMovieMotionHumanPreparedLimb | undefined)[] = [];
    for (const contact of motion.contacts) {
      if (
        contact.kind !== "grip" ||
        contact.part !== hand ||
        contact.support.kind !== "prop"
      )
        continue;
      for (const track of tracks) {
        const input: IAutoMovieMotionHumanPreparedInput | undefined =
          motion.inputs.find(({ name }): boolean => name === track.input);
        if (
          input?.target.type !== "root" ||
          input.target.entity !== contact.support.subject
        )
          continue;
        const start: number = Math.max(track.start, contact.start * motion.end);
        const end: number = Math.min(track.end, contact.end * motion.end);
        if (start >= end) continue;
        const contains: (t: number) => boolean = AutoMovieCoreMotionSampling.prepareContains(
          {
            start: offset + start,
            end: offset + end,
          },
        );
        active.push((t: number) => contains(t) ? track : undefined);
      }
    }
    if (active.length === 0) return undefined;
    const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
      hand,
      lower,
    ]);
    const seedOf: ReturnType<typeof prepareReadHumanLimbSeed> = prepareReadHumanLimbSeed(
      body,
      limb,
    );
    return (
      t: number,
      pose: IAutoMoviePose,
    ): IAutoMovieHumanLimbGoal | undefined => {
      for (const read of active) {
        const track: IAutoMovieMotionHumanPreparedLimb | undefined = read(t);
        if (track === undefined) continue;
        const placed: IAutoMovieResolvedBones = bones(pose);
        const wrist: IAutoMovieResolvedBone = placed[AutoMovieCoreBoneIndex[hand]]!;
        const seed: IAutoMovieSwivelSeed | null = seedOf(pose);
        return {
          point: wrist.worldPosition,
          rotation: wrist.worldRotation,
          bend: placed[AutoMovieCoreBoneIndex[lower]]!.worldPosition,
          contact: track.pivot!,
          planted: true,
          reach: "exact",
          ...(seed === null ? {} : { seed }),
        };
      }
      return undefined;
    };
  }
  const left: Read | undefined = prepare("left");
  const right: Read | undefined = prepare("right");
  return left === undefined && right === undefined
    ? undefined
    : (side, t, pose) => (side === "left" ? left : right)?.(t, pose);
}
