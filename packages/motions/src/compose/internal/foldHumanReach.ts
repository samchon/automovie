import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanLimits } from "../../authoring/AutoMovieMotionHumanLimits";
import type { HumanReachTrajectoryRead } from "./HumanReachTrajectoryRead";
import type { IHumanReachTrajectoryGoal } from "./IHumanReachTrajectoryGoal";
import { HUMAN_REACH_DOWN } from "./HUMAN_REACH_DOWN";

/*
 * A middle-joint goal's read (an elbow, a forearm's point, a knee or a shin's
 * point laid on the effector frame). The elbow and the knee fold the limb at
 * the middle joint's flexion range end (`AutoMovieMotionHumanLimits`), as a
 * strike with the elbow or the knee folds the distal segment fully behind the
 * striking joint; a forearm's or a shin's point lands with the limb near its
 * extension, flexed by the reach margin's least flexion (the defaults'
 * `reach.margin`), as a forearm smash or a round kick's shin lands. The fold
 * lies in the
 * plane through the root joint (the shoulder or the hip), the middle joint
 * and the bend's hint, the distal segment folding away from the hint, the side
 * the joint points to. A point `share` along the distal segment sets the
 * middle joint back from it by that share of the segment, the fold read once
 * more from there. The end joint's goal is the folded segment's end, and the bend
 * is the middle joint's own place, so the solve bends the limb onto it. The
 * root joint and the hint are read on the posture so far at each second.
 */
export function foldHumanReach(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanReachTrajectoryGoal,
  limb: "arm" | "leg",
  share: number,
  frame: (
    posture: IAutoMovieMotionHumanPosture,
    seconds: number,
  ) => IAutoMovieRigidTransform,
  toward: (
    posture: IAutoMovieMotionHumanPosture,
    seconds: number,
  ) => IAutoMovieVector3,
): HumanReachTrajectoryRead {
  const side: AutoMovieHumanSide = props.side;
  const lower: number =
    limb === "arm" ? context.body.measure.forearm : context.body.measure.shank;
  const middle: AutoMovieHumanoidBone =
    limb === "arm" ? `${side}LowerArm` : `${side}LowerLeg`;
  const root: AutoMovieHumanoidBone =
    limb === "arm" ? `${side}UpperArm` : `${side}UpperLeg`;
  const flexion: number = (() => {
    if (share === 0)
      return (
        AutoMovieMotionHumanLimits.of(context).joints[middle]?.flexion
          ?.maximum ?? 0
      );
    const least: IAutoMovieMotionHumanDefault.INumbered =
      AutoMovieMotionHumanDefaults.number(context, { key: "reach.margin" });
    props.uses.push(least.use);
    return least.value;
  })();
  const fold: number = (flexion * Math.PI) / 180;
  const axial: number = Math.cos(fold);
  const lateral: number = Math.sin(fold);
  return (
    posture: IAutoMovieMotionHumanPosture,
    seconds: number,
  ): IAutoMovieHumanLimbGoal => {
    const at: IAutoMovieVector3 = frame(posture, seconds).position;
    const shoulder: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
      target: { type: "link", link: root },
      seconds,
      before: (): IAutoMovieMotionHumanPosture => posture,
    }).position;
    const pole: IAutoMovieVector3 = toward(posture, seconds);
    // The distal segment's direction with the middle joint at `joint`: the
    // upper segment's line turned by the fold, away from the hint.
    function distal(joint: IAutoMovieVector3): IAutoMovieVector3 {
      const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(joint, shoulder),
      );
      const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        pole,
        joint,
      );
      const square: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        offset,
        AutoMovieEngineVector3.scale(
          along,
          AutoMovieEngineVector3.dot(offset, along),
        ),
      );
      // A hint on the upper segment's line names no side: fold downward.
      const away: IAutoMovieVector3 =
        AutoMovieEngineVector3.length(square) > 1e-9
          ? AutoMovieEngineVector3.normalize(
              AutoMovieEngineVector3.scale(square, -1),
            )
          : AutoMovieEngineVector3.normalize(
              AutoMovieEngineVector3.subtract(
                HUMAN_REACH_DOWN,
                AutoMovieEngineVector3.scale(
                  along,
                  AutoMovieEngineVector3.dot(HUMAN_REACH_DOWN, along),
                ),
              ),
            );
      return AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(along, axial),
        AutoMovieEngineVector3.scale(away, lateral),
      );
    }
    let joint: IAutoMovieVector3 = at;
    let direction: IAutoMovieVector3 = distal(joint);
    if (share > 0) {
      joint = AutoMovieEngineVector3.subtract(
        at,
        AutoMovieEngineVector3.scale(direction, share * lower),
      );
      direction = distal(joint);
    }
    return {
      point: AutoMovieEngineVector3.add(
        joint,
        AutoMovieEngineVector3.scale(direction, lower),
      ),
      bend: joint,
    };
  };
}
