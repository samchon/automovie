import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieFilmFrameClock,
  IAutoMovieProductionFrameBoundaryToGridTick,
  IAutoMovieProductionFrameRate,
} from "@automovie/interface";

import { filmFinding } from "../diagnostics/filmFinding";
import type { IPreparedFrameClock } from "./IPreparedFrameClock";
import { clockInputs } from "./clockInputs";
import { frameBoundaryTick } from "./frameBoundaryTick";
import { prepareFrameClock } from "./prepareFrameClock";
import { scaleClockRatio } from "./scaleClockRatio";

export function readClock(): IAutoMovieFilmFrameClock {
  function prepare(
    rate: IAutoMovieProductionFrameRate,
    errors: IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[],
    field: string = "rate",
  ): IPreparedFrameClock | null {
    const clock: IPreparedFrameClock | null = prepareFrameClock(rate);
    if (clock === null)
      for (const key of ["denominator", "numerator"] as const)
        if (!(Number.isSafeInteger(rate[key]) && rate[key] > 0))
          errors.push(filmFinding(
            "film.clock", "clock", [field, key], rate[key], "A positive safe integer",
            "A frame rate requires two exact positive terms.",
            "Express frames per second as a ratio of positive safe integers.",
          ));
    return clock;
  }
  function result(
    errors: IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[],
    value: number | null,
    name: string,
    input: unknown,
    reason: string,
    fix: string,
  ): ReturnType<IAutoMovieFilmFrameClock["boundary"]> {
    if (errors.length !== 0) return { success: false, value: null, errors };
    if (value !== null) return { success: true, value };
    return { success: false, value: null, errors: [filmFinding(
      "film.clock", "clock", [name], input, "A representable whole clock value", reason, fix,
    )] };
  }
  return {
    rate(pair: readonly [number, number]): ReturnType<IAutoMovieFilmFrameClock["rate"]> {
      const errors: IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[] =
        clockInputs([["framesPerSecond", pair[0], 1, 0], ["framesPerSecond", pair[1], 1, 1]]);
      if (errors.length) return { success: false, value: null, errors };
      return { success: true, value: prepareFrameClock({ numerator: pair[0], denominator: pair[1] })!.rate };
    },
    ticksPerFrame(pair: readonly [number, number], rate: IAutoMovieProductionFrameRate): ReturnType<IAutoMovieFilmFrameClock["ticksPerFrame"]> {
      const errors: IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[] = [];
      const clock: IPreparedFrameClock | null = prepare(rate, errors);
      errors.push(...clockInputs([["secondsPerTick", pair[0], 1, 0], ["secondsPerTick", pair[1], 1, 1]]));
      return result(errors, clock?.ticksPerFrame(pair) ?? null, "secondsPerTick", pair,
        "This time base gives a fractional or unsafe tick count per frame.",
        "Use a time base that divides the frame period exactly.");
    },
    boundary(frame: number, step: number): ReturnType<IAutoMovieFilmFrameClock["boundary"]> {
      return result(clockInputs([["frame", frame, 0], ["ticksPerFrame", step]]),
        frameBoundaryTick(frame, step), "frame", frame,
        "The frame boundary exceeds the safe tick range.", "Use a shorter span or a coarser exact clock.");
    },
    frame(tick: number, step: number): ReturnType<IAutoMovieFilmFrameClock["frame"]> {
      const errors: IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[] =
        clockInputs([["tick", tick, 0], ["ticksPerFrame", step]]);
      return result(errors, errors.length === 0 && tick % step === 0 ? tick / step : null, "tick", tick,
        "The stream timestamp lies between frame boundaries.", "Supply an exact frame boundary.");
    },
    gridTick(request: IAutoMovieProductionFrameBoundaryToGridTick.IProps): ReturnType<IAutoMovieFilmFrameClock["gridTick"]> {
      const { frame, frameRate, ticksPerSecond, rounding } = request;
      const errors: IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[] = clockInputs([["frame", frame, 0]]);
      const clock: IPreparedFrameClock | null = prepare(frameRate, errors, "frameRate");
      errors.push(...clockInputs([["ticksPerSecond", ticksPerSecond]]));
      const tick: number | null = errors.length || clock === null ? null : scaleClockRatio(
        BigInt(frame) * BigInt(clock.rate.denominator) * BigInt(ticksPerSecond),
        BigInt(clock.rate.numerator), rounding,
      );
      return result(errors, tick, "frame", frame, "The rounded boundary exceeds the safe tick range.",
        "Use a shorter duration or fewer destination ticks per second.");
    },
    seconds(frame: number, rate: IAutoMovieProductionFrameRate): ReturnType<IAutoMovieFilmFrameClock["seconds"]> {
      const errors: IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[] = clockInputs([["frame", frame, 0]]);
      const clock: IPreparedFrameClock | null = prepare(rate, errors);
      if (clock === null || errors.length) return { success: false, value: null, errors };
      return { success: true, value: clock.seconds(frame)! };
    },
    frameCount(duration: number, rate: IAutoMovieProductionFrameRate): ReturnType<IAutoMovieFilmFrameClock["frameCount"]> {
      const errors: IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[] = [];
      if (!(duration > 0 && duration <= Number.MAX_VALUE))
        errors.push(filmFinding("film.clock", "clock", ["durationSeconds"], duration,
          "A positive duration in seconds", "The encoded span has no positive duration.",
          "Supply the elapsed time of the output interval."));
      const clock: IPreparedFrameClock | null = prepare(rate, errors);
      return result(errors, clock?.frames(duration, "nearest") ?? null, "durationSeconds", duration,
        "The encoded count exceeds the safe frame range.", "Shorten the duration or lower the frame rate.");
    },
  };
}
