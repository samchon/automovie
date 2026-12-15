import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbReference,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrasp,
} from "@automovie/interface";

import type { IFixedHumanHandover } from "../action-preparation/IFixedHumanHandover";
import type { IFixedHumanPlan } from "../action-preparation/IFixedHumanPlan";
import { prepareFixedHumanPlan } from "../action-preparation/prepareFixedHumanPlan";
import type { IFitted } from "../body-kinematics/prepare-human-grasp-search/IFitted";
import type { IStrokeKey } from "../body-kinematics/prepare-human-grasp-search/IStrokeKey";
import type { IGraspDemand } from "./IGraspDemand";
import type { IGraspDemandScore } from "./IGraspDemandScore";

/** Keep only scalar readings for entry-posture rides and future tool demands. */
export function prepareGraspStroke(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): (key: IAutoMovieMotionHumanGrasp.IKey, demand?: IGraspDemand) => IStrokeKey {
  const handover: IFixedHumanHandover | undefined = context.handover;
  const fixed: IFixedHumanHandover["fixed"] = handover?.fixed;
  let index: number = 0;
  return (key: IStrokeKey, demand?: IGraspDemand): IStrokeKey => {
    if (fixed === undefined || key.posture !== context.entry.posture)
      return key;
    const slots: IFixedHumanPlan<IGraspDemandScore>[] = (fixed.grasp ??= []);
    const slot: IFixedHumanPlan<IGraspDemandScore> = (slots[index++] ??= {});
    key.measure = (
      fit: () => IFitted,
      reference: IAutoMovieHumanLimbReference,
    ): IGraspDemandScore => {
      // Each ride follows the candidate's own arm configuration. The
      // demanding action instead chooses its elbow without that reference.
      const { bend } = key;
      const { point, rotation } = demand?.frame ?? key.wrist;
      const inputs: unknown[] = [
        side, bend.x, bend.y, bend.z,
        point.x, point.y, point.z,
        rotation.x, rotation.y, rotation.z, rotation.w,
      ];
      if (demand === undefined)
        inputs.push(...reference.upper, ...reference.lower, reference.weight);
      else {
        // A reader can move the same vector, even a non-enumerable coordinate.
        const { tool, back, bound, least, attitude }: IGraspDemand = demand;
        const { tip, axis } = tool;
        inputs.push(back, bound, least, attitude, tool.side, tool.prop, tool.length,
          tip.x, tip.y, tip.z, axis.x, axis.y, axis.z);
      }
      return prepareFixedHumanPlan(context, slot, inputs, (): IGraspDemandScore => {
        const { miss, departure, judged }: IFitted = fit();
        return { success: true, miss, departure, judged };
      });
    };
    return key;
  };
}
