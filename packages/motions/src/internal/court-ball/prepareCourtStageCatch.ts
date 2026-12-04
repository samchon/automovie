import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanIntercept,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanIntercept } from "../../authoring/AutoMovieMotionHumanIntercept";
import type { AutoMovieMotionHumanCourt } from "../../sport/AutoMovieMotionHumanCourt";

/** Prepare the launch reception with the requested hand or both palms. */
export function prepareCourtStageCatch(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCourt.IStageCatch>,
): IAutoMovieMotionHumanPrepared {
  if (context.params.hands !== undefined) {
    const { phases, base, part }: IAutoMovieMotionHumanIntercept.IPreparedPaired =
      AutoMovieMotionHumanIntercept.preparePaired(context, context.params);
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [part],
      decisive: "contact",
      family: "catchObject",
      interrupts: PAIRED_CATCH_INTERRUPTS,
      accepts: CATCH_ACCEPTS,
      ...(context.carrier === undefined ? {} : { overlay: true }),
    });
  }
  const { phases, base, part }: IAutoMovieMotionHumanIntercept.IPreparedSingle =
    AutoMovieMotionHumanIntercept.prepareSingle(context, {
      ...context.params,
      anticipation: 0.1,
      recovery: 1.15,
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [part],
    decisive: "contact",
    family: "catchObject",
    interrupts: CATCH_INTERRUPTS,
    accepts: CATCH_ACCEPTS,
    ...(context.carrier === undefined ? {} : { overlay: true }),
  });
}

/** A catch can enter as a gesture or look ends during the approach. */
const CATCH_ACCEPTS: IAutoMovieMotionHumanPrepared["accepts"] =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "gesture", window: "anytime", blend: "quick" },
      { target: "look", window: "anytime", blend: "quick" },
    ],
  });

/** Continue with the ball once the incoming motion has been absorbed. */
const CATCH_INTERRUPTS: IAutoMovieMotionHumanPrepared["interrupts"] =
  catchInterrupts();

/** Keep the paired reception's 0.2 s pass and throw cuts. */
const PAIRED_CATCH_INTERRUPTS: IAutoMovieMotionHumanPrepared["interrupts"] =
  catchInterrupts(0.2);



function catchInterrupts(
  blend?: number,
): IAutoMovieMotionHumanPrepared["interrupts"] {
  const transition: { blend?: number } = blend === undefined ? {} : { blend };
  return AutoMovieMotionHumanCut.table({
    rows: [
      {
        target: "ballSport",
        window: { start: "secured", end: 1 },
        ...transition,
      },
      {
        target: "throwObject",
        window: { start: "secured", end: 1 },
        ...transition,
      },
      {
        target: "stand",
        window: { start: "secured", end: 1 },
        blend: "deliberate",
      },
      {
        target: "walk",
        window: { start: "secured", end: 1 },
        blend: "deliberate",
      },
    ],
  });
}
