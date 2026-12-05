import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanTypeText,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareJitter as humanSkillPrepareJitter } from "../striking-timing/human-skill/prepareJitter";

/** Prepare the press instants before building the fingertip trajectories. */
export function typeTextTiming(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTypeText.IParams>,
  count: number,
): ITypingTiming {
  const pause: IAutoMovieMotionHumanTypeText.IPause | undefined =
    context.params.pauseAfter;
  if (pause !== undefined) {
    AutoMovieMotionHumanRefusal.Bound.integer("pauseAfter.key", pause.key);
    AutoMovieMotionHumanRefusal.Bound.within(
      "pauseAfter.key",
      pause.key,
      1,
      count - 1,
    );
    AutoMovieMotionHumanRefusal.Bound.least(
      "pauseAfter.seconds",
      pause.duration,
      0,
      "s",
    );
  }
  const { value: interval, use } = AutoMovieMotionHumanVariation.quantity(
    context,
    { range: INTERVAL },
  );
  const jitter: ReturnType<typeof humanSkillPrepareJitter> =
    humanSkillPrepareJitter(context.skill);
  const strokes: IAutoMovieMotionHumanPhases.IPhase[] = Array.from(
    { length: count },
    (_, i: number): IAutoMovieMotionHumanPhases.IPhase => ({
      name: `press${i + 1}`,
      // The occurrence's existing key stream keeps an unpaused take stable.
      length:
        jitter(context.random(`key${i}`), interval) +
        (pause?.key === i + 1 ? pause.duration : 0),
      fixed: true,
    }),
  );
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "lead", length: LEAD, fixed: true, event: false },
        ...strokes,
      ],
    });
  return {
    duration: phases.end,
    events: phases.events(),
    interval,
    times: strokes.map((stroke): number => phases.time(stroke.name)),
    use,
  };
}

interface ITypingTiming {
  duration: number;
  events: IAutoMovieMotionEvent[];
  interval: number;
  times: number[];
  use: IAutoMovieMotionHumanVariation.IUse;
}

/** Provisional lead from the entry to the first press, in seconds. */
const LEAD: number = 0.3;

/** Five characters per word, at the limits of the measured everyday sample. */
const INTERVAL: IAutoMovieMotionHumanVariation.IRange = {
  key: "typeText.interval",
  novice: 60 / (34 * 5),
  elite: 60 / (79 * 5),
  unit: "s",
  axis: "speed",
  source: {
    type: "cited",
    citation: "Feit, Weir and Oulasvirta 2016, How We Type, Figure 3",
  },
};
