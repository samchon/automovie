import {
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedAim,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { aimPreparedPoint } from "../../human-performance-aim/aimPreparedPoint";
import { preparePlacePreparedBone } from "../../prepared-track-sampling/preparePlacePreparedBone";
import { prepareTurnPreparedJoint } from "../../prepared-track-sampling/prepareTurnPreparedJoint";

/**
 * Prepare the turn of a chain of joints that points its axis at a target.
 *
 * ozz-animation 744eb9d99f, `samples/look_at/sample_look_at.cc`, whose job is
 * `src/animation/runtime/ik_aim_job.cc`. The aimed joint turns first and each
 * ancestor after it, each by its weight of the turn that remains. Two things
 * differ from ozz. Each joint stops at its range, and the chain takes the
 * least turn, without the pole that rolls ozz's joints upright.
 *
 * The solve, its arrival check and the playback all use this one reader.
 *
 * @param body The performer's body.
 * @param aim The chain from its root to the aimed bone with each joint's
 *   weight, the axis in the aimed bone's frame and the point it leaves from.
 * @returns A reader of the turned posture, from the posture beneath, the world
 *   target and the share of the whole aim.
 */
export function prepareTurnAim(
  body: IAutoMovieMotionHumanBody,
  aim: Pick<IAutoMovieMotionHumanPreparedAim, "chain" | "axis" | "point">,
): (
  posture: IAutoMovieMotionHumanPosture,
  target: IAutoMovieVector3,
  share: number,
) => IAutoMovieMotionHumanPosture {
  const { axis, point }: typeof aim = aim;
  const joints: readonly IJoint[] = aim.chain.map(
    ({ bone, weight }: IAutoMovieMotionHumanPreparedAim.ILink): IJoint => ({
      bone,
      weight,
      place: preparePlacePreparedBone(body, bone),
      turn: prepareTurnPreparedJoint(body, bone),
    }),
  );
  const tip: IJoint["place"] = joints.at(-1)!.place;
  const fromTip: readonly IJoint[] = [...joints].reverse();
  const identity: IAutoMovieQuaternion = AutoMovieCoreQuaternion.identity();
  return (
    posture: IAutoMovieMotionHumanPosture,
    target: IAutoMovieVector3,
    share: number,
  ): IAutoMovieMotionHumanPosture => {
    const angles: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    const turned: IAutoMovieMotionHumanPosture = { ...posture, joints: angles };
    for (const { bone, weight, place, turn } of fromTip) {
      const end: IAutoMovieRigidTransform = tip(turned);
      const joint: IAutoMovieRigidTransform = place(turned);
      const toward: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        target,
        joint.position,
      );
      angles[bone] = turn(
        angles[bone],
        joint.rotation,
        AutoMovieCoreQuaternion.prepareSlerp(
          identity,
          AutoMovieCoreMath.prepareRotationBetween(
            aimPreparedPoint(
              AutoMovieCoreVector3.subtract(
                point === undefined
                  ? end.position
                  : AutoMovieCoreRigidTransform.preparePoint(end)(point),
                joint.position,
              ),
              AutoMovieCoreQuaternion.rotateVector(end.rotation, axis),
              AutoMovieCoreVector3.length(toward),
            ),
          )(toward),
        )(share * weight),
      );
    }
    return turned;
  };
}

/** One joint of the chain with its readers. */
interface IJoint extends IAutoMovieMotionHumanPreparedAim.ILink {
  readonly place: ReturnType<typeof preparePlacePreparedBone>;
  readonly turn: ReturnType<typeof prepareTurnPreparedJoint>;
}
