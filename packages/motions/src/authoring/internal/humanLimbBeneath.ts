import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  readPreparedRotation,
  readPreparedVector,
} from "../../perform/internal/readPreparedCurve";
import { AutoMovieMotionHumanFrame } from "../AutoMovieMotionHumanFrame";

/*
 * The limb track a part beneath writes for a limb at a second: the last of
 * the context's `beneath` parts' tracks on that limb whose window holds the
 * second, as the evaluator lays later tracks over earlier ones, with the live
 * input its goal is held in; none when no part beneath writes the limb then.
 *
 * It reads prepared data only, so a command keys over what lies beneath it
 * without sampling a motion.
 */
export function humanLimbBeneath(
  context: IAutoMovieMotionHumanActionContext,
  limb: AutoMovieHumanLimb,
  seconds: number,
): humanLimbBeneath.IBeneath | undefined {
  const parts: readonly IAutoMovieMotionHumanPreparedPart[] =
    context.beneath ?? [];
  const track: IAutoMovieMotionHumanPreparedLimb | undefined = parts
    .flatMap(
      (
        part: IAutoMovieMotionHumanPreparedPart,
      ): readonly IAutoMovieMotionHumanPreparedTrack[] => part.tracks,
    )
    .filter(
      (
        track: IAutoMovieMotionHumanPreparedTrack,
      ): track is IAutoMovieMotionHumanPreparedLimb =>
        track.type === "limb" &&
        track.limb === limb &&
        track.from <= seconds &&
        seconds <= track.to,
    )
    .at(-1);
  if (track === undefined) return undefined;
  const input: IAutoMovieMotionHumanPreparedInput | undefined =
    track.input === undefined
      ? undefined
      : parts
          .flatMap(
            (
              part: IAutoMovieMotionHumanPreparedPart,
            ): readonly IAutoMovieMotionHumanPreparedInput[] => part.inputs,
          )
          .find(
            (input: IAutoMovieMotionHumanPreparedInput): boolean =>
              input.name === track.input,
          );
  return { track, ...(input === undefined ? {} : { input }) };
}
export namespace humanLimbBeneath {
  /* A limb track beneath and the live input its goal is held in. */
  export interface IBeneath {
    /* The track. */
    track: IAutoMovieMotionHumanPreparedLimb;

    /* The input its goal is held in; the world when absent. */
    input?: IAutoMovieMotionHumanPreparedInput;
  }

  /* The goal a track beneath holds at a second. */
  export interface IGoal {
    /* The wrist's or ankle's place in the input's frame, metres. */
    point: IAutoMovieVector3;

    /* The hand's or foot's rotation in that frame. */
    rotation: IAutoMovieQuaternion;

    /* The input's world frame at the second; absent in the world. */
    frame?: IAutoMovieRigidTransform;

    /* The wrist's or ankle's place in the world, metres. */
    world: IAutoMovieVector3;
  }

  /*
   * The goal a track beneath holds at a second: its curves read there, and
   * its input's frame read as the evaluator reads it, its delay behind.
   */
  export function goal(
    context: IAutoMovieMotionHumanActionContext,
    beneath: IBeneath,
    seconds: number,
  ): IGoal {
    const point: IAutoMovieVector3 = readPreparedVector(
      beneath.track.position,
      seconds,
    );
    const rotation: IAutoMovieQuaternion = readPreparedRotation(
      beneath.track.rotation,
      seconds,
    );
    if (beneath.input === undefined) return { point, rotation, world: point };
    const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
      context,
      {
        target: beneath.input.target,
        seconds: seconds - (beneath.input.delay ?? 0),
      },
    );
    return {
      point,
      rotation,
      frame,
      world: AutoMovieEngineRigidTransform.point(frame, point),
    };
  }
}
