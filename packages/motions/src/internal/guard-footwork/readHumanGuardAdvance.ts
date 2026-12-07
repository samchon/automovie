import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGuard,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { readHumanGuardStance } from "../guard-pose/readHumanGuardStance";

/** Read the advance allowed by reach and the current stance. */
export function readHumanGuardAdvance(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGuard.IAdvance,
): IAutoMovieVector3 {
  const lack: number = -AutoMovieMotionHumanReach.prepareMeasure(context, {
    limb: `${props.side}Arm`,
    side: props.side,
    target: props.target,
    effector: props.effector,
  })(0).slack;
  const toward: IAutoMovieVector3 = AutoMovieEngineVector3.horizontal(
    AutoMovieEngineVector3.subtract(
      AutoMovieMotionHumanFrame.prepareAt(context, {
        target: props.target,
      })(0).position,
      context.entry.posture.root,
    ),
  );
  const apart: number = AutoMovieEngineVector3.length(toward);
  return lack > 0 && apart > 0
    ? AutoMovieEngineVector3.scale(
        toward,
        Math.min(lack, readHumanGuardStance(context).length) / apart,
      )
    : { x: 0, y: 0, z: 0 };
}
