import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPreparedLimbGoal } from "../../perform/internal/IPreparedLimbGoal";
import { readPreparedLimb } from "../../perform/internal/readPreparedLimb";
import { prepareHumanCurve } from "./prepareHumanCurve";

/*
 * A leg closed on its ankle's world keys, with the swivel and twist the entry
 * stands it in, so a planted foot needs no fit. With `settled` they return by
 * that second to the knee's own plane, where a leg that travels swings.
 */
export function prepareHumanLegTrack(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanLegKeys,
): IAutoMovieMotionHumanPreparedLimb {
  const bones: IAutoMovieSkeletonPoseResolution.IReading =
    context.body.poseResolution.read(context.entry.pose);
  const hips: IAutoMovieResolvedBone = bones.bone(bones.index("hips"));
  const entered: IPreparedLimbGoal = readPreparedLimb(
    context.body,
    `${props.side}Leg`,
    { position: hips.worldPosition, rotation: hips.worldRotation },
    {
      upper: jointOf(context, `${props.side}UpperLeg`),
      lower: jointOf(context, `${props.side}LowerLeg`),
      end: jointOf(context, `${props.side}Foot`),
    },
  );
  return {
    type: "limb",
    limb: `${props.side}Leg`,
    from: props.from,
    to: props.to,
    position: prepareHumanCurve({
      type: "vector",
      keys: props.keys.map(
        (key: IHumanLegKey): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
          type: key.type,
          time: key.time,
          value: key.ankle,
        }),
      ),
    }),
    rotation: prepareHumanCurve({
      type: "rotation",
      keys: props.keys.map(
        (key: IHumanLegKey): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
          type: key.type,
          time: key.time,
          value: key.rotation,
        }),
      ),
    }),
    swivel: settling(entered.swivel, props),
    twist: settling(entered.twist, props),
  };
}

/*
 * A leg's keys.
 */
export interface IHumanLegKeys {
  /*
   * The leg.
   */
  side: AutoMovieHumanSide;

  /*
   * The ankle's keys, in time order.
   */
  keys: readonly IHumanLegKey[];

  /*
   * The second the track starts to write.
   */
  from: number;

  /*
   * The second it stops.
   */
  to: number;

  /*
   * The second, after `from`, the knee is back in its own plane; it keeps the
   * entry's throughout when absent.
   */
  settled?: number;
}

/*
 * One key of a leg.
 */
export interface IHumanLegKey {
  /*
   * Whether the foot rests here or passes through.
   */
  type: "stop" | "pass";

  /*
   * The motion's second.
   */
  time: number;

  /*
   * The ankle, world metres.
   */
  ankle: IAutoMovieVector3;

  /*
   * The foot's rotation.
   */
  rotation: IAutoMovieQuaternion;
}

/*
 * An angle kept as it entered, or brought to 0 by the settling second.
 */
function settling(
  value: number,
  props: IHumanLegKeys,
): IAutoMovieMotionHumanPreparedCurve {
  return prepareHumanCurve({
    type: "scalar",
    keys: [
      { type: "stop", time: props.from, value },
      ...(props.settled === undefined
        ? []
        : [{ type: "stop" as const, time: props.settled, value: 0 }]),
    ],
  });
}

/*
 * An entry joint's record, clinical zero when the pose leaves it out.
 */
function jointOf(
  context: IAutoMovieMotionHumanActionContext,
  bone: AutoMovieHumanoidBone,
): IAutoMovieJointPose {
  return (
    context.entry.pose.joints.find(
      (joint: IAutoMovieJointPose): boolean => joint.bone === bone,
    ) ?? { bone, flexion: 0, abduction: 0, twist: 0 }
  );
}
