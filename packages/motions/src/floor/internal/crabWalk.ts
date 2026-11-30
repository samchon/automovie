import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanCrabWalk,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { motionHumanCrabWalk } from "../../compose/floor/motionHumanCrabWalk";

/** The chest-up crawl's action law and its original reference values. */
export const crabWalk: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanCrabWalk.IParams> &
  Pick<
    typeof motionHumanCrabWalk,
    "SETTLE" | "STRIDE" | "CYCLE" | "SKIN" | "LIFT" | "SHAPES"
  > = {
  ...AutoMovieMotionHumanAuthoring.law({
    name: "crabWalk",
    interrupts: {
      getUp: [
        {
          window: { start: "settled", end: 1 },
          kind: "inertialize",
          entry: 0,
          blend: AutoMovieMotionHumanCut.blend("deliberate"),
        },
      ],
    },
    plan: act,
  }),
  SETTLE: motionHumanCrabWalk.SETTLE,
  STRIDE: motionHumanCrabWalk.STRIDE,
  CYCLE: motionHumanCrabWalk.CYCLE,
  SKIN: motionHumanCrabWalk.SKIN,
  LIFT: motionHumanCrabWalk.LIFT,
  SHAPES: motionHumanCrabWalk.SHAPES,
};

const SETTLE: IAutoMovieMotionHumanVariation.IRange = {
  key: "crabWalk.settle",
  novice: motionHumanCrabWalk.SETTLE,
  elite: motionHumanCrabWalk.SETTLE,
  unit: "s",
  source: {
    type: "provisional",
    missing: "timing of the shift onto the four support points",
  },
  axis: "timing",
  scatter: [0.12, 0.05],
};

const CYCLE: IAutoMovieMotionHumanVariation.IRange = {
  key: "crabWalk.cycle",
  novice: motionHumanCrabWalk.CYCLE,
  elite: motionHumanCrabWalk.CYCLE,
  unit: "s",
  source: {
    type: "provisional",
    missing: "stride periods during chest-up crawling",
  },
  axis: "timing",
  scatter: [0.12, 0.05],
};

type Instant = "start" | "settled" | "arrived";

function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrabWalk.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const cycle: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: CYCLE });
  const phases: IAutoMovieMotionHumanPhases<Instant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "lowering",
          length: { type: "range", range: SETTLE },
          event: false,
          fixed: true,
        },
        {
          name: "settled",
          length:
            cycle.value *
            AutoMovieMotionHumanBase.crabCycles(context, context.params.to),
          fixed: true,
        },
        { name: "arrived", length: 0 },
      ],
    });
  const base: IAutoMovieMotionHumanActionPlan =
    AutoMovieMotionHumanBase.crabWalk(context, {
      ...context.params,
      phases,
      from: "start",
      settled: "settled",
      arrived: "arrived",
    });
  return { phases, base: { ...base, variations: [cycle.use] }, parts: [] };
}
