import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesBeats,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareAuthoredHumanPhaseSequence } from "../phase-clock/prepareAuthoredHumanPhaseSequence";
import { prepareHumanBeatClock } from "./prepareHumanBeatClock";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { noHumanMotionValue } from "../human-refusal-diagnostics/noHumanMotionValue";

/** Place a fixed lead-in before each beat and hold after the last one. */
export function prepareHumanBeatSequence(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanPhases.IBeatSequenceSpec,
): IAutoMovieResult<IAutoMovieMotionHumanPhases.IBeatSequence, IAutoMovieMotionError, IAutoMovieMotionHumanPhases.IBeatSequence | null> {
  const nominal: number = 60 / props.bpm;
  const clock = prepareHumanBeatClock(
    context,
    {
      source: props.source ?? { type: "tempo", bpm: props.bpm, offset: nominal },
      count: props.count,
    },
  );
  if (clock.value === null) return noHumanMotionValue(clock);
  const { beats: times, spans }: IAutoMovieMotionHumanPhasesBeats = clock.value;
  const first = admitHumanNumericRange("first beat", times[0]!, {
    kind: "range", minimum: 0, maximum: null, unit: "s", open: "minimum",
  });
  if (!first.success) return first;
  const lead = admitHumanNumericRange("lead", props.lead, {
    kind: "range", minimum: 0, maximum: 1, unit: "",
  });
  if (!lead.success) return lead;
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
          time: time - (spans[index - 1] ?? first.value) * lead.value,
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
  const value: IAutoMovieMotionHumanPhases.IBeatSequence = {
    phases: prepareAuthoredHumanPhaseSequence(context, {
      phases: lengths,
      ...(props.finish === undefined ? {} : { names: { [previous]: props.finish } }),
    }),
    windows,
  };
  return { ...clock, value };
}
