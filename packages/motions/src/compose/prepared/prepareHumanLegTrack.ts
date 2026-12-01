import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import type { IPreparedLimbGoal } from "../../perform/internal/IPreparedLimbGoal";
import { readPosedLimb } from "../../perform/internal/readPosedLimb";
import type { IHumanLegKey } from "./IHumanLegKey";
import type { IHumanLegKeys } from "./IHumanLegKeys";
import { prepareHumanCurve } from "./prepareHumanCurve";
import { settleHumanLegAngle } from "./settleHumanLegAngle";

/*
 * A leg closed on its ankle's keys, in the world or in its support's live
 * frame, with the swivel and twist the entry stands it in, so a planted foot
 * stays while the trunk moves over it and needs no fit. With `settled` they
 * return by that second to the knee's own plane, where a leg that travels
 * swings.
 */
export function prepareHumanLegTrack(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanLegKeys,
): IAutoMovieMotionHumanPreparedLimb {
  const bones: IAutoMovieSkeletonPoseResolution.IReading =
    context.body.poseResolution.read(context.entry.pose);
  const entered: IPreparedLimbGoal = readPosedLimb(
    context.body,
    `${props.side}Leg`,
    AutoMovieEngineRigidTransform.bone(
      bones.bone(
        bones.index(context.body.chains[`${props.side}Leg`]!.parent!),
      ),
    ),
    context.entry.pose,
  );
  return {
    type: "limb",
    limb: `${props.side}Leg`,
    from: props.from,
    to: props.to,
    ...(props.input === undefined ? {} : { input: props.input }),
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
    swivel: settleHumanLegAngle(entered.swivel, props),
    twist: settleHumanLegAngle(entered.twist, props),
  };
}
