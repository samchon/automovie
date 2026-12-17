import type {
  AutoMovieMotionSampleSide,
  IAutoMovieMotionClockSample,
  IAutoMovieMotionOccurrence,
  IAutoMovieMotionOutput,
  IAutoMovieMotionTrack,
} from "@automovie/interface";

import type { MotionTrace } from "./MotionTrace";
import { countMotionWork } from "./countMotionWork";

/**
 * Instrument published readers after the last call returns. Shared transforms
 * count reads on their original producer inside bindMotionFrame.
 */
export function traceMotionOutput(
  trace: MotionTrace,
  generation: number,
  output: IAutoMovieMotionOutput,
): IAutoMovieMotionOutput {
  const { root, path, iterations }: IAutoMovieMotionOccurrence = output.occurrence;
  const occurrence: IAutoMovieMotionOccurrence = {
    root,
    path: [...path],
    iterations: [...iterations],
  };
  function sample<T>(read: (time: number) => T): (time: number) => T {
    return (time: number): T => {
      countMotionWork(trace, generation, occurrence, "sample");
      return read(time);
    };
  }
  switch (output.type) {
    case "track": {
      const track: IAutoMovieMotionTrack = output.value;
      switch (track.type) {
        case "scalar":
          return {
            ...output,
            value: { ...track, at: sample(track.at) },
          };
        case "joint":
          return {
            ...output,
            value: { ...track, at: sample(track.at) },
          };
        case "position":
          return {
            ...output,
            value: { ...track, at: sample(track.at) },
          };
        case "rotation":
          return {
            ...output,
            value: { ...track, at: sample(track.at) },
          };
        case "transform":
          return output;
      }
      break;
    }
    case "clock": {
      const clock: typeof output.value = output.value;
      return { ...output, value: {
        projected: clock.projected, time: sample(clock.time.bind(clock)),
        read: (
          side: AutoMovieMotionSampleSide,
        ): ((
          film: number,
        ) => IAutoMovieMotionClockSample) =>
          sample(clock.read(side)),
      } };
    }
    case "flightLaunch":
      if (output.value.success) {
        const flight: typeof output.value.value = output.value.value;
        return {
          ...output,
          value: {
            ...output.value,
            value: { ...flight, at: sample(flight.at.bind(flight)) },
          },
        };
      }
      break;
    case "flightContinuation":
      if (output.value.success && output.value.value !== null) {
        const arc: typeof output.value.value = output.value.value;
        return {
          ...output,
          value: {
            ...output.value,
            value: { ...arc, at: sample(arc.at.bind(arc)) },
          },
        };
      }
      break;
    case "frame":
    case "ackermannDrive":
    case "animalDraft":
    case "emit":
    case "flightImpact":
    case "human":
    case "pickUpLift":
    case "leggedFootfalls":
    case "leggedMove":
    case "movement":
    case "scalar":
      return output;
  }
  return output;
}
