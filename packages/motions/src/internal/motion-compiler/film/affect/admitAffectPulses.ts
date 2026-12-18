import type {
  IAutoMovieErrorRange,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPulses,
  IAutoMovieResult,
} from "@automovie/interface";

import { admitHumanNumericRange } from "../../../human-refusal-diagnostics/admitHumanNumericRange";
import { createHumanRangeRefusal } from "../../../human-refusal-diagnostics/createHumanRangeRefusal";
import { toHumanMotionError } from "../../../human-refusal-diagnostics/toHumanMotionError";

const FINITE: IAutoMovieErrorRange = {
  kind: "range",
  minimum: null,
  maximum: null,
  unit: "",
};
const POSITIVE: IAutoMovieErrorRange = {
  kind: "range",
  minimum: 0,
  maximum: null,
  unit: "s",
  open: "minimum",
};
const SPREAD: IAutoMovieErrorRange = {
  kind: "range",
  minimum: 0,
  maximum: 1,
  unit: "",
  open: "maximum",
};

/**
 * Find what keeps a display from being keyed: a number out of its range, or
 * keys that do not follow one another within its duration.
 *
 * @param shown The display.
 * @returns The findings, none when it can be keyed.
 */
export function admitAffectPulses(
  shown: IAutoMovieMotionHumanPulses,
): readonly IAutoMovieMotionError[] {
  const errors: IAutoMovieMotionError[] = [];
  range("duration", shown.duration, POSITIVE);
  range("amplitude", shown.amplitude, FINITE);
  if (errors.length !== 0) return errors;
  shown.pulses.forEach(
    ({ pattern }: IAutoMovieMotionHumanPulses.IPulse, i: number): void => {
      const path: string = `pulses[${i}].pattern`;
      if (pattern.type === "keys")
        ordered(
          `${path}.keys`,
          pattern.keys.map(
            ({ share = 0, seconds = 0 }: IAutoMovieMotionHumanPulses.IKey) =>
              share * shown.duration + seconds,
          ),
          shown.duration,
        );
      else {
        range(`${path}.interval`, pattern.interval, POSITIVE);
        range(`${path}.spread`, pattern.spread ?? 0, SPREAD);
        range(`${path}.first`, pattern.first ?? 0, {
          ...FINITE,
          minimum: 0,
        });
        if (pattern.quickens !== undefined)
          range(`${path}.quickens.minimum`, pattern.quickens.minimum, {
            ...POSITIVE,
            unit: "",
          });
        ordered(
          `${path}.beat`,
          pattern.beat.map(
            ({ seconds }: IAutoMovieMotionHumanPulses.IBeatKey) => seconds,
          ),
          Infinity,
        );
      }
    },
  );
  return errors;

  function range(
    axis: string,
    value: number,
    feasible: IAutoMovieErrorRange,
  ): void {
    const admitted: IAutoMovieResult<number, IAutoMovieMotionError, null> =
      admitHumanNumericRange(axis, value, feasible);
    if (!admitted.success) errors.push(...admitted.errors);
    // An endless range holds an infinity, and no key can stand there.
    else if (!Number.isFinite(value))
      errors.push(
        createHumanRangeRefusal(axis, value, feasible, toHumanMotionError),
      );
  }

  /** Keys rise from the start to the end. */
  function ordered(
    axis: string,
    times: readonly number[],
    end: number,
  ): void {
    const wrong: number = times.findIndex(
      (time: number, i: number): boolean =>
        !(time >= 0 && time <= end && (i === 0 || time > times[i - 1]!)),
    );
    if (wrong !== -1)
      errors.push(
        toHumanMotionError({
          kind: "parameter",
          axis: `${axis}[${wrong}]`,
          value: times[wrong]!,
          feasible: {
            kind: "range",
            minimum: wrong === 0 ? 0 : times[wrong - 1]!,
            maximum: end,
            unit: "s",
            ...(wrong === 0 ? {} : { open: "minimum" as const }),
          },
          reason: `the key stands at ${times[wrong]!} s, not after the one before it and within the display`,
          fix: "lengthen the display or put its keys in time order",
        }),
      );
  }
}
