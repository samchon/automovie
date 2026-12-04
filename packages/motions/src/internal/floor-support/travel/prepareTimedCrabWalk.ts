import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanCrabWalk,
} from "@automovie/interface";
import type { ICrabWalkRoute } from "./ICrabWalkRoute";
import { measureCrabWalkRoute } from "./measureCrabWalkRoute";
import { planHumanCrabWalk } from "./planHumanCrabWalk";
import { prepareHumanPlan } from "../../../compose/prepared/prepareHumanPlan";
import {
  AutoMovieMotionHumanPhases,
} from "../../../authoring/AutoMovieMotionHumanPhases";
import {
  AutoMovieMotionHumanVariation,
} from "../../../authoring/AutoMovieMotionHumanVariation";

/** Apply a single duration draw across the whole strides of the measured route. */
export function prepareTimedCrabWalk(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCrabWalk.IParams,
  timing: IAutoMovieMotionHumanBase.ICrabWalkTiming,
): IAutoMovieMotionHumanBase.IPreparedCrabWalk {
  const route: ICrabWalkRoute = measureCrabWalkRoute(
    props.to,
    context.body.measure.stature,
  );
  const { value: cycle } = AutoMovieMotionHumanVariation.quantity(context, {
    range: timing.cycle,
  });
  const phases: IAutoMovieMotionHumanBase.IPreparedCrabWalk["phases"] =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "lowering", length: timing.settle, fixed: true, event: false },
        { name: "settled", length: cycle * route.cycles, fixed: true },
        { name: "arrived", length: 0 },
      ],
    });
  return {
    phases,
    base: prepareHumanPlan(
      planHumanCrabWalk(
        context,
        {
          ...props,
          phases,
          start: "start",
          settled: "settled",
          arrived: "arrived",
        },
        route,
      ),
    ),
  };
}
