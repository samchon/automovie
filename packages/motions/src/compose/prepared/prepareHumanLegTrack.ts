import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedLimb,
} from "@automovie/interface";

import type { IPreparedLimbGoal } from "../../perform/internal/IPreparedLimbGoal";
import { prepareReadPosedLimb } from "../../perform/internal/readPosedLimb";
import type { IHumanLegKey } from "./IHumanLegKey";
import type { IHumanLegKeys } from "./IHumanLegKeys";
import { prepareFrameHumanBone } from "./frameHumanBone";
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
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const limb: AutoMovieHumanLimb =
    props.side === "left" ? "leftLeg" : "rightLeg";
  const entered: IPreparedLimbGoal = prepareReadPosedLimb(body, limb)(
    prepareFrameHumanBone(
      body,
      body.chains[limb]!.parent!,
    )(body.poseResolution.read(context.entry.pose)),
    context.entry.pose,
  );
  return {
    type: "limb",
    limb,
    start: props.start,
    end: props.end,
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
