import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLieOnSurface,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Lie down on a raised surface from sitting on its edge, or sit back up.
 */
export function floorLieOnSurface(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLieOnSurface>,
): IAutoMovieMotionHumanPrepared {
  const p: IAutoMovieMotionHumanLieOnSurface = context.params;
  const hold: number = AutoMovieMotionHumanRefusal.Bound.least(
    "hold",
    p.hold ?? 0,
    0,
    "s",
  );
  const from: "lowering" | "sitUp" = p.rise === true ? "sitUp" : "lowering";
  const end: "lateral" | "supine" | "seated" =
    p.rise === true ? "seated" : (p.position ?? "supine");
  const viaSide: boolean = (p.position ?? "supine") === "supine";
  const stage: IAutoMovieMotionHumanPhases.Length = {
    type: "range",
    range: {
      key: "lieOnSurface.stage",
      novice: 1.2,
      elite: 1.2,
      unit: "s",
      source: {
        type: "provisional",
        missing: "timing and trial variation as adults move between an edge seat and lying",
      },
      axis: "timing",
      scatter: [0.12, 0.05],
    },
  };
  const phases: IAutoMovieMotionHumanPhases<string> = AutoMovieMotionHumanPhases.sequence(
    context,
    {
      ...(p.manner === undefined ? {} : { manner: p.manner }),
      phases: [
        { name: from, length: stage },
        ...(viaSide ? [{ name: "lateral", length: stage }] : []),
        { name: end, length: 0 },
        { name: "settled", length: hold, still: true },
      ],
    },
  );
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    interrupts: {
      any: [
        {
          window: { start: "settled", end: 1 },
          kind: "inertialize",
          entry: 0,
        },
      ],
    },
    phases,
    base: AutoMovieMotionHumanBase.lieOn(context, {
      phases,
      start: from,
      times: viaSide ? ["lateral", end] : [end],
      prop: p.prop,
      edge: p.edge,
      ...(p.surface === undefined ? {} : { surface: p.surface }),
      ...(p.position === undefined ? {} : { position: p.position }),
      ...(p.rise === undefined ? {} : { rise: p.rise }),
    }),
    parts: [],
    decisive: "settled",
  });
}
