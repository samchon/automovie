import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanLieOnSurface,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesRanged,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Lies on a bed or sofa from its edge seat, or rises from lying to that seat.
 * Each stage's timing uses the performer's skill and seed. The settled pose
 * holds for the requested duration, scaled by the manner's hold factor.
 */
export const lieOnSurface: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanLieOnSurface> =
  AutoMovieMotionHumanAuthoring.law({
    name: "lieOnSurface",
    interrupts: {
      any: [
        { window: { start: "settled", end: 1 }, kind: "inertialize", entry: 0 },
      ],
    },
    plan: act,
  });

const STAGE: IAutoMovieMotionHumanVariation.IRange = {
  key: "lieOnSurface.stage",
  novice: 1.2,
  elite: 1.2,
  unit: "s",
  source: {
    type: "provisional",
    missing:
      "timing and trial variation as adults move between an edge seat and lying",
  },
  axis: "timing",
  scatter: [0.12, 0.05],
};

type Arrival = "lateral" | "supine" | "seated";
type Instant = "lowering" | "sitUp" | Arrival | "settled";

function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLieOnSurface>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const p: IAutoMovieMotionHumanLieOnSurface = context.params;
  const hold: number = AutoMovieMotionHumanRefusal.Bound.least("hold", p.hold ?? 0, 0, "s");
  const from: Instant = p.rise === true ? "sitUp" : "lowering";
  const end: Arrival = p.rise === true ? "seated" : (p.position ?? "supine");
  const viaSide: boolean = (p.position ?? "supine") === "supine";
  const at: readonly Arrival[] = viaSide ? ["lateral", end] : [end];
  const length: IAutoMovieMotionHumanPhasesRanged = {
    type: "range",
    range: STAGE,
  };
  const phases: IAutoMovieMotionHumanPhases<Instant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      ...(p.manner === undefined ? {} : { manner: p.manner }),
      phases: [
        { name: from, length },
        ...(viaSide ? [{ name: "lateral" as const, length }] : []),
        { name: end, length: 0 },
        { name: "settled", length: hold, still: true },
      ],
    });
  return {
    phases,
    base: AutoMovieMotionHumanBase.lieOn(context, {
      phases,
      from,
      at,
      prop: p.prop,
      edge: p.edge,
      ...(p.surface === undefined ? {} : { surface: p.surface }),
      ...(p.position === undefined ? {} : { position: p.position }),
      ...(p.rise === undefined ? {} : { rise: p.rise }),
    }),
    decisive: "settled",
    parts: [],
  };
}
