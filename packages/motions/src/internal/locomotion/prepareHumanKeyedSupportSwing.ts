import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { prepareReadHumanLimbSeed } from "../body-kinematics/prepareReadHumanLimbSeed";
import { prepareHumanLegGoalAt } from "../leg-placement/prepareHumanLegGoalAt";
import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";
import { prepareHumanLimbTrackResult } from "../prepared-tracks/prepareHumanLimbTrackResult";
import { prepareHumanKeyedSupportSwingTimes } from "./prepareHumanKeyedSupportSwingTimes";

/**
 * Lay the leg's track that carries a swinging foot along its path.
 *
 * The path is the one the postures between the two supports were fitted on. It
 * is keyed at each displayed frame. Where the fit left the foot within its site
 * tolerance of the path but beyond the leg's reach, the key takes the foot
 * displayed there.
 *
 * @param path The foot's placement at a second.
 * @param read The body's posture at a second with the foot sent to the path.
 * @param resolve The body's posture resolver.
 * @param frames The body's pose-to-bones reader.
 */
export function prepareHumanKeyedSupportSwing(
  context: IAutoMovieMotionHumanActionContext,
  swing: {
    /** The swinging foot. */
    side: AutoMovieHumanSide;
    /** The second it leaves its support. */
    start: number;
    /** The second it lands. */
    end: number;
  },
  path: (time: number) => IAutoMovieMotionHumanFoot.IPlacement,
  read: (time: number) => IAutoMovieMotionHumanPosture,
  resolve: (posture: IAutoMovieMotionHumanPosture) => { pose: IAutoMoviePose },
  frames: (pose: IAutoMoviePose) => IAutoMovieResolvedBones,
): ReturnType<typeof prepareHumanLimbTrackResult> {
  const { side, start, end }: typeof swing = swing;
  const goal: ReturnType<typeof prepareHumanLegGoalAt> = prepareHumanLegGoalAt(
    context.body,
    side,
  );
  const times: number[] = prepareHumanKeyedSupportSwingTimes(start, end);
  const readSeed: ReturnType<typeof prepareReadHumanLimbSeed> =
    prepareReadHumanLimbSeed(context.body, `${side}Leg`);
  return prepareHumanLimbTrackResult({
    body: context.body,
    limb: `${side}Leg`,
    start,
    end,
    command: "AutoMovieMotionHumanBase.support",
    ...(context.work === undefined ? {} : { work: context.work }),
    keys: times.map((time: number, i: number): IHumanLimbKey => {
      const posture: IAutoMovieMotionHumanPosture = read(time);
      const { pose }: ReturnType<typeof resolve> = resolve(posture);
      const placed: IAutoMovieMotionHumanFoot.IPlacement = path(time);
      const shown: IAutoMovieResolvedBone = frames(pose)[
        AutoMovieCoreBoneIndex[`${side}Foot`]
      ]!;
      const missed: number = AutoMovieCoreVector3.distance(
        shown.worldPosition,
        placed.ankle,
      );
      // A leg the body shows on its foot's place plays back as shown: its
      // swivel and twist are the verified seed of that key.
      const kept: boolean = missed <= AutoMovieCoreFilmTolerance.SITE;
      const { ankle, rotation }: IAutoMovieMotionHumanFoot.IPlacement =
        kept && missed > AutoMovieCoreFilmTolerance.REFINEMENT
          ? { ankle: shown.worldPosition, rotation: shown.worldRotation }
          : placed;
      const seed: IAutoMovieSwivelSeed | null = kept ? readSeed(pose) : null;
      return {
        type: i === 0 || i === times.length - 1 ? "stop" : "pass",
        time,
        goal: { ...goal(posture, ankle, rotation, false), rotation },
        pose,
        ...(seed === null
          ? {}
          : { fitted: { swivel: seed.swivel, twist: seed.twist } }),
      };
    }),
  });
}
