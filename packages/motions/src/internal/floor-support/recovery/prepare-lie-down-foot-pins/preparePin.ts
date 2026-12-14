import {
  AutoMovieCoreKinematics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFootPitch } from "../../../foot-support/humanFootPitch";
import type {
  prepareHumanFootSockets,
} from "../../../foot-support/prepareHumanFootSockets";
import { prepareHumanFootOffset } from "../../../jump/prepareHumanFootOffset";
import { lieDownBearingLowest } from "../lieDownBearingLowest";
import type { Bones } from "./Bones";
import type { IPinned } from "./IPinned";
import type { Pin } from "./Pin";

/**
 * One foot's pin about the retained point of its sole, selected by the sole it
 * lands on.
 */
export function preparePin(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  constraint: Parameters<typeof AutoMovieCoreKinematics.getConstraint>[1],
  sockets: ReturnType<typeof prepareHumanFootSockets>,
  standing: readonly IAutoMovieMotionHumanFoot.ISocket[],
  landing: readonly IAutoMovieMotionHumanFoot.ISocket[],
): Pin {
  const k: number = lieDownBearingLowest(landing);
  // The foot's point of contact at the standing key, world metres.
  const point: IAutoMovieVector3 = standing[k]!.point;
  if (landing[k]!.socket !== "toe")
    return (
      root: IAutoMovieVector3,
      bones: Bones,
      ankle: IAutoMovieResolvedBone,
      knee: IAutoMovieResolvedBone,
    ): IPinned => ({
      toes: undefined,
      goal: {
        point: AutoMovieCoreVector3.add(
          point,
          AutoMovieCoreVector3.subtract(
            ankle.worldPosition,
            sockets(bones)[k]!.point,
          ),
        ),
        rotation: ankle.worldRotation,
        bend: AutoMovieCoreVector3.add(knee.worldPosition, root),
        planted: true,
      },
    });
  // The toe hinge's available extension, degrees, when its skin bears.
  const extension: number =
    AutoMovieCoreKinematics.getConstraint(`${side}Toes`, constraint)?.flexion
      ?.max ?? 0;
  const offset: (toes: number) => IAutoMovieVector3 = prepareHumanFootOffset(
    body,
    side,
    "toe",
  );
  return (
    root: IAutoMovieVector3,
    _bones: Bones,
    ankle: IAutoMovieResolvedBone,
    knee: IAutoMovieResolvedBone,
  ): IPinned => {
    // The front of the forefoot stays level on its entry point while
    // the heel rises, up to the toe hinge's admitted extension. The
    // ankle retains its actual world rotation about the material toe.
    const toes: number = Math.min(
      extension,
      Math.max(0, -humanFootPitch(ankle.worldRotation)),
    );
    return {
      toes: [toes, 0, 0],
      goal: {
        point: AutoMovieCoreVector3.subtract(
          point,
          AutoMovieCoreQuaternion.rotateVector(
            ankle.worldRotation,
            offset(toes),
          ),
        ),
        rotation: ankle.worldRotation,
        bend: AutoMovieCoreVector3.add(knee.worldPosition, root),
        planted: true,
      },
    };
  };
}
