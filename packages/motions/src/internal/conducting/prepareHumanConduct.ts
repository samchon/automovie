import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanConduct,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanInstrumentStroke,
  AutoMovieMotionHumanTrace,
} from "../../authoring";
import { HUMAN_CONDUCTING_FIGURES } from "./HUMAN_CONDUCTING_FIGURES";

/** Stage a metered baton action around the prepared beat figure. */
export function prepareHumanConduct(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanConduct.IParams>,
): IAutoMovieMotionHumanPrepared {
  const { baton, meter }: IAutoMovieMotionHumanConduct.IParams = context.params;
  const { phases, side, path, ratios }: AutoMovieMotionHumanInstrumentStroke.IBeatFigurePlan =
    AutoMovieMotionHumanInstrumentStroke.beatFigure(context, {
      ...context.params,
      ictuses: HUMAN_CONDUCTING_FIGURES[meter],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanTrace.along(context, {
        phases,
        start: "start",
        end: "end",
        effector: { type: "held", prop: baton, site: "tip" },
        frame: { type: "root" },
        path,
        ratios,
      }),
      AutoMovieMotionHumanCustody.carry(context, {
        phases,
        prop: baton,
        sides: [side],
        start: "start",
        end: "end",
      }),
    ],
    family: "conduct",
    decisive: "strokeStart",
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [
        {
          target: "any",
          window: { start: "strokeEnd", end: 1 },
          blend: "deliberate",
          keep: ["grip"],
        },
      ],
    }),
  });
}
