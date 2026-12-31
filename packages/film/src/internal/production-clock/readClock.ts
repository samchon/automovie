import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieFilmFrameClock,
  IAutoMovieProductionFrameBoundaryToGridTick,
  IAutoMovieProductionFrameRate,
} from "@automovie/interface";

import { filmFinding } from "../diagnostics/filmFinding";
import { displayTime } from "../edit-clock/displayTime";
import { exactSeconds } from "../edit-clock/exactSeconds";
import { frameTime } from "../edit-clock/frameTime";
import { subtractTime } from "../edit-clock/subtractTime";
import type { IPreparedFrameClock } from "./IPreparedFrameClock";
import { clockInputs } from "./clockInputs";
import { exactFrameCount } from "./exactFrameCount";
import { frameBoundaryTick } from "./frameBoundaryTick";
import { locateFrameCount } from "./locateFrameCount";
import { numericRate } from "./numericRate";
import { prepareFrameClock } from "./prepareFrameClock";
import { scaleClockRatio } from "./scaleClockRatio";

const MAX_PREPARED_RATES: number = 64;

export function readClock(): IAutoMovieFilmFrameClock {
  const preparedRates: Map<string, IPreparedFrameClock> = new Map();
  let lastNumerator: number = 0;
  let lastDenominator: number = 0;
  let lastPrepared: IPreparedFrameClock | null = null;

  function cachedPrepare(
    rate: IAutoMovieProductionFrameRate,
  ): IPreparedFrameClock | null {
    const { numerator, denominator } = rate;
    if (
      lastPrepared !== null &&
      numerator === lastNumerator &&
      denominator === lastDenominator
    ) {
      return lastPrepared;
    }
    if (
      !Number.isSafeInteger(numerator) ||
      numerator <= 0 ||
      !Number.isSafeInteger(denominator) ||
      denominator <= 0
    ) {
      return null;
    }
    const key: string = `${numerator}/${denominator}`;
    let clock: IPreparedFrameClock | undefined = preparedRates.get(key);
    if (clock === undefined) {
      const created: IPreparedFrameClock | null = prepareFrameClock(rate);
      if (created === null) return null;
      if (preparedRates.size >= MAX_PREPARED_RATES) {
        const oldest: string | undefined = preparedRates.keys().next().value;
        if (oldest !== undefined) preparedRates.delete(oldest);
      }
      preparedRates.set(key, created);
      clock = created;
    }
    lastNumerator = numerator;
    lastDenominator = denominator;
    lastPrepared = clock;
    return clock;
  }

  function prepare(
    rate: IAutoMovieProductionFrameRate,
    errors: IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[],
    field: string = "rate",
  ): IPreparedFrameClock | null {
    const clock: IPreparedFrameClock | null = cachedPrepare(rate);
    if (clock === null)
      for (const key of ["denominator", "numerator"] as const)
        if (!Number.isSafeInteger(rate[key]) || rate[key] <= 0)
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
    return {
      success: false,
      value: null,
      errors: [
        filmFinding(
          "film.clock",
          "clock",
          [name],
          input,
          "A representable whole clock value",
          reason,
          fix,
        ),
      ],
    };
  }
  return {
    rate(
      pair: number | readonly [number, number],
    ): ReturnType<IAutoMovieFilmFrameClock["rate"]> {
      if (typeof pair === "number") return numericRate(pair);
      const errors: IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[] =
        clockInputs([["framesPerSecond", pair[0], 1, 0], ["framesPerSecond", pair[1], 1, 1]]);
      if (errors.length) return { success: false, value: null, errors };
      return { success: true, value: prepareFrameClock({ numerator: pair[0], denominator: pair[1] })!.rate };
    },
    ticksPerFrame(
      pair: readonly [number, number],
      rate: IAutoMovieProductionFrameRate,
    ): ReturnType<IAutoMovieFilmFrameClock["ticksPerFrame"]> {
      const errors: IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[] = [];
      const clock: IPreparedFrameClock | null = prepare(rate, errors);
      errors.push(...clockInputs([["secondsPerTick", pair[0], 1, 0], ["secondsPerTick", pair[1], 1, 1]]));
      return result(errors, clock?.ticksPerFrame(pair) ?? null, "secondsPerTick", pair,
        "This time base gives a fractional or unsafe tick count per frame.",
        "Use a time base that divides the frame period exactly.");
    },
    boundary(
      frame: number,
      step: number,
    ): ReturnType<IAutoMovieFilmFrameClock["boundary"]> {
      return result(clockInputs([["frame", frame, 0], ["ticksPerFrame", step]]),
        frameBoundaryTick(frame, step), "frame", frame,
        "The frame boundary exceeds the safe tick range.", "Use a shorter span or a coarser exact clock.");
    },
    frame(
      tick: number,
      step: number,
    ): ReturnType<IAutoMovieFilmFrameClock["frame"]> {
      const errors: IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[] =
        clockInputs([["tick", tick, 0], ["ticksPerFrame", step]]);
      return result(errors, errors.length === 0 && tick % step === 0 ? tick / step : null, "tick", tick,
        "The stream timestamp lies between frame boundaries.", "Supply an exact frame boundary.");
    },
    gridTick(
      request: IAutoMovieProductionFrameBoundaryToGridTick.IProps,
    ): ReturnType<IAutoMovieFilmFrameClock["gridTick"]> {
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
    seconds(frame: number, rate: IAutoMovieProductionFrameRate, originFrame: number = 0,
      openingSecond?: number): ReturnType<IAutoMovieFilmFrameClock["seconds"]> {
      const errors: IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[] = clockInputs([["frame", frame, 0]]);
      const validOpening: boolean = openingSecond !== undefined && openingSecond >= 0;
      if (openingSecond !== undefined && !validOpening)
        errors.push(filmFinding("film.clock", "clock", ["openingSecond"], openingSecond,
          "Finite nonnegative seconds", "This cut has no grid position.", "Supply the opening time in seconds."));
      errors.push(...clockInputs([["originFrame", originFrame, 0]]));
      if (Number.isSafeInteger(originFrame) && originFrame > frame)
        errors.push(filmFinding("film.clock", "clock", ["originFrame"], originFrame,
          "A frame no later than the requested frame", "The elapsed time is negative.", "Use the opening frame."));
      const clock: IPreparedFrameClock | null = prepare(rate, errors);
      if (
        clock !== null && validOpening && Number.isSafeInteger(originFrame) && originFrame >= 0
      ) {
        const previous: number | null = originFrame === 0 ? null : clock.seconds(originFrame - 1);
        const next: number | null = originFrame === 0 ? null : clock.seconds(originFrame + 1);
        const validOpening: boolean = originFrame === 0
          ? openingSecond === 0
          : previous !== null && next !== null && previous < openingSecond! && openingSecond! < next;
        if (!validOpening)
          errors.push(filmFinding("film.clock", "clock", ["openingSecond"], openingSecond,
            "An opening within adjacent frames",
            "The opening cut does not belong to the opening frame.",
            "Supply an opening second strictly between the neighbouring output frames."));
      }
      if (clock === null || errors.length)
        return { success: false, value: null, errors };
      if (
        frame === originFrame || openingSecond === undefined || originFrame === 0
      )
        return { success: true, value: clock.seconds(frame - originFrame)! };
      const seconds: number = displayTime(subtractTime(frameTime(frame, rate), exactSeconds(openingSecond)));
      return result(errors, seconds > 0 ? seconds : null, "openingSecond", openingSecond,
        "The opening cut reaches or exceeds this later frame.", "Choose a cut before this boundary.");
    },
    frameCount(duration: number, rate: IAutoMovieProductionFrameRate,
      rounding: "nearest" | "exact" | "floor" | "ceiling" = "nearest"): ReturnType<IAutoMovieFilmFrameClock["frameCount"]> {
      const errors: IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[] = [];
      const boundary: boolean = rounding === "floor" || rounding === "ceiling";
      if (boundary ? duration < 0 : duration <= 0)
        errors.push(filmFinding("film.clock", "clock", ["durationSeconds"], duration,
          boundary ? "A nonnegative time in seconds" : "A positive duration in seconds", "The time is outside its domain.",
          "Supply the elapsed time of the output interval."));
      const clock: IPreparedFrameClock | null = prepare(rate, errors);
      if (rounding !== "nearest" && clock && errors.length === 0)
        return result(errors, exactFrameCount(clock, duration, rounding === "exact" ? undefined : rounding), "durationSeconds", duration,
          "The time has no unique representable frame index.", "Use a unique displayed end boundary.");
      return result(errors, clock?.frames(duration, "nearest") ?? null, "durationSeconds", duration,
        "The encoded count exceeds the safe frame range.", "Shorten the duration or lower the frame rate.");
    },
    step(
      seconds: number,
      rate: IAutoMovieProductionFrameRate,
      direction: -1 | 1,
      origin: number = 0,
    ): ReturnType<NonNullable<IAutoMovieFilmFrameClock["step"]>> {
      const errors: IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[] = [];
      // Reject infinite inputs before subtracting or adding origin.
      if (Math.abs(seconds) === Infinity)
        errors.push(filmFinding(
          "film.clock", "clock", ["seconds"], seconds, "A finite time in seconds",
          "An infinite instant has no neighbouring frame boundary.",
          "Supply a finite second on the clock.",
        ));
      const clock: IPreparedFrameClock | null = prepare(rate, errors);
      if (direction !== -1 && direction !== 1)
        errors.push(filmFinding(
          "film.clock", "clock", ["direction"], direction, "Either -1 or 1",
          "A frame step must move backward (-1) or forward (1).",
          "Supply -1 to step back or 1 to step forward.",
        ));
      // Reject infinite grid origins before measuring elapsed time.
      if (Math.abs(origin) === Infinity)
        errors.push(filmFinding(
          "film.clock", "clock", ["origin"], origin, "A finite origin in seconds",
          "An infinite grid origin has no representable frame boundaries.",
          "Supply a finite grid origin in seconds.",
        ));
      if (errors.length !== 0 || clock === null)
        return { success: false, value: null, errors };
      if (seconds < origin) return { success: true, value: origin };
      const elapsed: number = seconds - origin;
      // Detect overflow when subtracting a large negative origin.
      if (elapsed === Infinity)
        return result(errors, null, "seconds", seconds,
          "The elapsed time from the grid origin overflowed.",
          "Supply a second within finite distance of the origin.");
      let passed: number;
      let onBoundary: boolean;
      if (elapsed === 0) {
        passed = 0;
        onBoundary = true;
      } else {
        const located = locateFrameCount(clock, elapsed, "floor");
        if (located.exact && located.frame !== null) {
          passed = located.frame;
          onBoundary = true;
        } else {
          const floored: number | null = located.frame;
          if (floored === null)
            return result(errors, null, "seconds", seconds,
              "The time has no unique representable frame index.",
              "Use a second within the safe frame range of the clock.");
          const at: number | null = clock.seconds(floored);
          const next: number | null = clock.seconds(floored + 1);
          // Compare published origin-shifted boundaries to prevent rounding
          // drift in `seconds - origin` from stalling adjacent frame steps.
          if (next !== null && origin + next === seconds) {
            passed = floored + 1;
            onBoundary = true;
          } else if (at !== null && origin + at === seconds) {
            passed = floored;
            onBoundary = true;
          } else {
            passed = floored;
            onBoundary = false;
          }
        }
      }
      const targetFrame: number = direction === 1
        ? passed + 1
        : onBoundary
          ? Math.max(0, passed - 1)
          : passed;
      const offset: number | null = clock.seconds(targetFrame);
      const stepped: number | null = offset === null ? null : origin + offset;
      // Detect overflow when adding the stepped boundary offset to the origin.
      if (stepped === null || Math.abs(stepped) === Infinity)
        return result(errors, null, "seconds", seconds,
          "The neighbouring frame boundary exceeds the safe frame range.",
          "Use a shorter span or a coarser frame rate.");
      return { success: true, value: stepped };
    },
  };
}
