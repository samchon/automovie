import type {
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesBeat,
} from "@automovie/interface";

/** Name a lead-in before each beat and a hold after the last one. */
export function declareHumanBeatSequence(
  props: IAutoMovieMotionHumanPhases.IBeatSequenceSpec,
): IAutoMovieMotionHumanPhases.IBeatSequence {
  const interval: number = 60 / props.bpm;
  const beat: Omit<IAutoMovieMotionHumanPhasesBeat, "index"> = {
    type: "beat",
    source: props.source ?? { type: "tempo", bpm: props.bpm, offset: interval },
    count: props.count,
  };
  const windows: readonly IAutoMovieMotionHumanPhases.IBeatWindow[] = Array.from(
    { length: props.count },
    (_, index: number): IAutoMovieMotionHumanPhases.IBeatWindow => ({
      leave: `lift${index + 1}`,
      time: `beat${index + 1}`,
    }),
  );
  const last: string = `beat${props.count}`;
  return {
    timing: {
      type: "sequence",
      props: {
        phases: [
          ...windows.flatMap(
            (
              window: IAutoMovieMotionHumanPhases.IBeatWindow,
              index: number,
            ): IAutoMovieMotionHumanPhases.IPhase[] => [
              {
                name: windows[index - 1]?.time ?? "ready",
                length: { ...beat, index, lead: props.lead },
                event: index !== 0,
              },
              { name: window.leave, length: { ...beat, index }, event: false },
            ],
          ),
          {
            name: last,
            length: { ...beat, index: props.count, closing: interval },
            fixed: true,
          },
        ],
        ...(props.finish === undefined
          ? {}
          : { names: { [last]: props.finish } }),
      },
    },
    windows,
  };
}
