import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanConduct,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanInstrumentStroke,
} from "../../primitives/human/authoring";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { noHumanMotionValue } from "../human-refusal-diagnostics/noHumanMotionValue";
import { CONDUCT } from "./CONDUCT";
import { HUMAN_CONDUCTING_FIGURES } from "./HUMAN_CONDUCTING_FIGURES";

/** Stage a metered baton action around the prepared beat figure. */
export function prepareHumanConduct(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanConduct.IParams>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const { baton, meter }: IAutoMovieMotionHumanConduct.IParams = context.params;
  const figure: ReturnType<typeof AutoMovieMotionHumanInstrumentStroke.beatFigure> = AutoMovieMotionHumanInstrumentStroke.beatFigure(
    context,
    {
      ...context.params,
      ictuses: HUMAN_CONDUCTING_FIGURES[meter],
    },
  );
  if (figure.value === null) return noHumanMotionValue(figure);
  const { phases, side, path, ratios }: AutoMovieMotionHumanInstrumentStroke.IBeatFigurePlan = figure.value;
  let clock: typeof phases = phases;
  if (!figure.success) {
    // A refused figure publishes neither its events nor its variation uses.
    const { uses: _uses, ...measured }: typeof phases = phases;
    clock = { ...measured, events: (): [] => [] };
  }
  const authored: ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> = CONDUCT(context, {
    clocks: [clock],
    operands: [
      {
        type: "custodyCarry",
        props: { prop: baton, sides: [side], start: "start", end: "end" },
      },
      {
        type: "traceAlong",
        props: {
          start: "start",
          end: "end",
          effector: { type: "held", prop: baton, site: "tip" },
          frame: { type: "root" },
          path,
          ratios,
        },
      },
    ],
    ...(figure.success ? {
      decisive: "strokeStart",
      interrupts: defineHumanCuts({
        rows: [
          {
            target: "any",
            window: { start: "strokeEnd", end: 1 },
            blend: "deliberate",
            keep: ["grip"],
          },
        ],
      }),
    } : {}),
  });
  const warnings: readonly IAutoMovieMotionError[] = [
    ...(figure.warnings ?? []),
    ...(authored.warnings ?? []),
  ];
  const metadata: Pick<typeof authored, "warnings"> = warnings.length === 0
    ? {}
    : { warnings };
  if (!figure.success)
    return {
      success: false,
      value: authored.value,
      errors: [...figure.errors, ...(authored.success ? [] : authored.errors)],
      ...metadata,
    };
  return { ...authored, ...metadata };
}
