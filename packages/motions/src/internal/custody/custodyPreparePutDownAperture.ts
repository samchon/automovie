import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanCustody,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { preparePutDownPlan } from "../put-down/preparePutDownPlan";
import { custodyPutDownPlan } from "./custodyPutDownPlan";

/**
 * Prepare a held prop's placement through a receptacle's opening into its
 * seat: the put-down planner's passage through the opening and the authored
 * stops, each read as its offset from the seat at the action's start.
 */
export function custodyPreparePutDownAperture(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCustody.IPutDownAperture>,
): IAutoMovieResult<IAutoMovieMotionHumanAuthoring.IPrepare, IAutoMovieMotionError, null> {
  const { prop, hand = "right", onto } = context.params;
  function plan(): ReturnType<typeof preparePutDownPlan> {
    function at(site: string): IAutoMovieVector3 {
      return AutoMovieMotionHumanFrame.prepareAt(context, {
        target: { type: "site", entity: onto.prop, site },
      })(0).position;
    }
    const seat: IAutoMovieVector3 = at(onto.point);
    function offset(site: string): IAutoMovieVector3 {
      return AutoMovieEngineVector3.subtract(at(site), seat);
    }
    return preparePutDownPlan(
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
    );
  }
  const read: ReturnType<typeof readHumanValidation<ReturnType<typeof plan>>> =
    readHumanValidation(context, plan);
  if (!read.success) return read;
  const staged: ReturnType<typeof plan> = read.value;
  if (!staged.success) return staged;
  const value: IAutoMovieMotionHumanAuthoring.IPrepare = custodyPutDownPlan(
    context, staged.value, hand,
  );
  return { ...staged, value };
}
