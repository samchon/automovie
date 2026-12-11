import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanCustody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";
import { preparePutDownPlan } from "../put-down/preparePutDownPlan";
import { custodyPutDownPlan } from "./custodyPutDownPlan";

/**
 * Prepare a held prop's placement through a receptacle's opening into its
 * seat: the put-down planner's passage through the opening and the authored
 * stops, each read as its offset from the seat at the action's start.
 */
export function custodyPreparePutDownAperture(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCustody.IPutDownAperture>,
): IAutoMovieMotionHumanAuthoring.IPrepare {
  const { prop, hand = "right", onto } = context.params;
  const at = (site: string): IAutoMovieVector3 =>
    AutoMovieMotionHumanFrame.prepareAt(context, {
      target: { type: "site", entity: onto.prop, site },
    })(0).position;
  const seat: IAutoMovieVector3 = at(onto.point);
  const offset = (site: string): IAutoMovieVector3 =>
    AutoMovieEngineVector3.subtract(at(site), seat);
  return custodyPutDownPlan(
    context,
    requireHumanValidation(preparePutDownPlan(
      {
        ...context,
        params: {
          type: "socket",
          prop,
          hand,
          onto: {
            prop: onto.prop,
            point: onto.point,
            ...(onto.via === undefined ? {} : { via: onto.via }),
          },
        },
      },
      offset(onto.aperture),
      {
        approach: (onto.approach ?? []).map(offset),
        insertion: (onto.insertion ?? []).map(offset),
      },
    )),
    hand,
  );
}
