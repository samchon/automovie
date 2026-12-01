import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanRoll,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";

/** The floor roll's action law and its original reference values. */
export const roll: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanRoll.IParams> &
  Pick<typeof AutoMovieMotionHumanBase.ROLL, "TUCK" | "CROUCH" | "TURN" | "SAMPLES"> = {
  ...AutoMovieMotionHumanAuthoring.law({
    name: "roll",
    interrupts: {
      any: [
        { window: { start: "risen", end: 1 }, kind: "inertialize", entry: 0 },
      ],
    },
    plan: act,
  }),
  TUCK: AutoMovieMotionHumanBase.ROLL.TUCK,
  CROUCH: AutoMovieMotionHumanBase.ROLL.CROUCH,
  TURN: AutoMovieMotionHumanBase.ROLL.TURN,
  SAMPLES: AutoMovieMotionHumanBase.ROLL.SAMPLES,
};

const CROUCH: IAutoMovieMotionHumanVariation.IRange = {
  key: "roll.crouch",
  novice: AutoMovieMotionHumanBase.ROLL.CROUCH,
  elite: AutoMovieMotionHumanBase.ROLL.CROUCH,
  unit: "s",
  source: {
    type: "provisional",
    missing: "crouch and rise timing in floor rolls",
  },
  axis: "timing",
  scatter: [0.12, 0.05],
};
const TURN: IAutoMovieMotionHumanVariation.IRange = {
  key: "roll.turn",
  novice: AutoMovieMotionHumanBase.ROLL.TURN,
  elite: AutoMovieMotionHumanBase.ROLL.TURN,
  unit: "s",
  source: {
    type: "provisional",
    missing: "turn timing in forward and backward floor rolls",
  },
  axis: "timing",
  scatter: [0.12, 0.05],
};

type Instant = "start" | "tucked" | "over" | "rolled" | "risen" | "end";

function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRoll.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const turn: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: TURN });
  const half: number = turn.value / 2;
  const phases: IAutoMovieMotionHumanPhases<Instant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "crouching",
          length: { type: "range", range: CROUCH },
          event: false,
          fixed: true,
        },
        { name: "tucked", length: half, fixed: true },
        { name: "over", length: half, fixed: true },
        {
          name: "rolled",
          length: { type: "range", range: CROUCH },
          fixed: true,
        },
        { name: "risen", length: 0 },
      ],
    });
  const base: IAutoMovieMotionHumanActionPlan = AutoMovieMotionHumanBase.roll(
    context,
    {
      phases,
      from: "start",
      tucked: "tucked",
      rolled: "rolled",
      risen: "risen",
      ...(context.params.direction === undefined
        ? {}
        : { direction: context.params.direction }),
    },
  );
  return {
    phases,
    base: { ...base, variations: [turn.use] },
    parts: [],
  };
}
