import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieJointPose,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";
import { prepareHumanRootTrack } from "../prepared-tracks/prepareHumanRootTrack";
import type { ICarriedEntry as IPrepareBaseAstrideRideCarriedEntry } from "../rider-placement/prepare-base-astride-ride/ICarriedEntry";

/** Read the displayed pose in the material frame when the entry is carried. */
export function prepareEnteredPose(
  context: IAutoMovieMotionHumanActionContext,
  end: number,
  carried?: IPrepareBaseAstrideRideCarriedEntry,
): IAutoMovieMotionHumanPreparedPart {
  const pose: IAutoMoviePose = context.entry.pose;
  // A displayed pose with no root stands at the entry posture's root and
  // heading, the frame the evaluator places a posture in.
  const world: IAutoMovieRigidTransform =
    pose.root === null
      ? {
          position: context.entry.posture.root,
          rotation: humanPostureHeading(context.entry.posture),
        }
      : { position: pose.root.translation, rotation: pose.root.rotation };
  const root: IAutoMovieRigidTransform =
    carried === undefined
      ? world
      : AutoMovieEngineRigidTransform.prepareRelative(carried.opening)(world);
  return prepareHumanPart({
    tracks: [
      prepareHumanRootTrack({
        start: 0,
        end,
        ...(carried === undefined ? {} : { input: carried.input.name }),
        position: [{ type: "stop", time: 0, value: root.position }],
        rotation: [{ type: "stop", time: 0, value: root.rotation }],
      }),
      ...pose.joints.map(
        (joint: IAutoMovieJointPose): IAutoMovieMotionHumanPreparedJoint => ({
          ...prepareHumanJointTrack({
            start: 0,
            end,
            bone: joint.bone,
            angles: [
              {
                type: "stop",
                time: 0,
                value: {
                  x: joint.flexion ?? 0,
                  y: joint.abduction ?? 0,
                  z: joint.twist ?? 0,
                },
              },
            ],
            blend: "replace",
          }),
          entered: true,
        }),
      ),
    ],
    ...(carried === undefined ? {} : { inputs: [carried.input] }),
    contacts: carried?.contacts ?? context.entry.supports.map(
      (
        support: IAutoMovieMotionHumanEntryState.ISupport,
      ): IAutoMovieMotionHumanPreparedContact => ({
        ...support,
        start: 0,
        end: 1,
      }),
    ),
  });
}
