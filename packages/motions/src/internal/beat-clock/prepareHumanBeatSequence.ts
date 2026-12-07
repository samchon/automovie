import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesBeats,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareAuthoredHumanPhaseSequence } from "../phase-clock/prepareAuthoredHumanPhaseSequence";
import { prepareHumanBeatClock } from "./prepareHumanBeatClock";

/** Place a fixed lead-in before each beat and hold after the last one. */
export function prepareHumanBeatSequence(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanPhases.IBeatSequenceSpec,
): IAutoMovieMotionHumanPhases.IBeatSequence {
  const nominal: number = 60 / props.bpm;
  const { beats: times, spans }: IAutoMovieMotionHumanPhasesBeats = prepareHumanBeatClock(
    context,
    {
      source: props.source ?? { type: "tempo", bpm: props.bpm, offset: nominal },
      count: props.count,
    },
  );
  const first: number = AutoMovieMotionHumanRefusal.Bound.above(
    "first beat",
    times[0]!,
    0,
    "s",
  );
  const lead: number = AutoMovieMotionHumanRefusal.Bound.within(
    "lead",
    props.lead,
    0,
    1,
  );
  const windows: IAutoMovieMotionHumanPhases.IBeatWindow[] = [];
  const lengths: IAutoMovieMotionHumanPhases.IPhase<string>[] = [];
  let previous: string = "ready";
  for (const [index, time] of times.entries()) {
    const window: IAutoMovieMotionHumanPhases.IBeatWindow = {
      leave: `lift${index + 1}`,
      time: `beat${index + 1}`,
    };
    lengths.push(
      {
        name: previous,
        length: {
          type: "at",
          time: time - (spans[index - 1] ?? first) * lead,
        },
        event: index !== 0,
      },
      { name: window.leave, length: { type: "at", time }, event: false },
    );
    windows.push(window);
    previous = window.time;
  }
  lengths.push({
    name: previous,
    length: spans.at(-1) ?? nominal,
    fixed: true,
  });
  return {
    phases: prepareAuthoredHumanPhaseSequence(context, {
      phases: lengths,
      ...(props.finish === undefined ? {} : { names: { [previous]: props.finish } }),
    }),
    windows,
  };
}
