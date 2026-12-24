import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieRandom,
  IAutoMovieMotionHumanPulses as Pulses,
} from "@automovie/interface";

import type { IStep } from "./IStep";

/**
 * Lay one pulse of a display out as steps from its first second, 0. The value
 * starts and ends at rest. A pattern that cannot be played gives the field at
 * fault and what it must hold.
 *
 * @param duration The seconds of the display.
 * @param amplitude The amplitude of the display, which may quicken a train.
 * @param random The stream of its irregular beats, null for a performer without
 *   a seed.
 */
export function pulseSteps(
  pattern: Context.IData<Pulses.IPulse["pattern"]>,
  duration: number,
  amplitude: number,
  random: IAutoMovieRandom | null,
): readonly IStep[] | pulseSteps.IRefusal {
  if (pattern.type === "keys") {
    const keys: readonly IKey[] = pattern.keys.map((
      { share = 0, seconds = 0, value },
    ) =>
      ({ at: share * duration + seconds, value }));
    if (!inOrder(keys) || keys.at(-1)!.at > duration + ROUNDING)
      return { field: "keys", expected: "keys in time order inside the display" };
    const open: boolean = keys.at(-1)!.at < duration - ROUNDING;
    if (leaps(keys[0]!) || (!open && keys.at(-1)!.value !== 0))
      return { field: "keys", expected: "rest at the start and the end of the display" };
    return layKeys(open ? [...keys, { at: duration, value: 0 }] : keys, 0, 0);
  }

  const { beat, first = 0, spread = 0, sizes, quickens } = pattern;
  if (spread > 0 && !random)
    return { field: "spread", expected: "a performer with a declared seed" };
  const keys: readonly IKey[] = beat.map(({ seconds: at, value }) => ({
    at,
    value,
  }));
  if (!inOrder(keys) || leaps(keys[0]!))
    return { field: "beat", expected: "keys in time order that start at rest" };
  const last: IKey = keys.at(-1)!;
  const interval: number = pattern.interval /
    (quickens ? Math.min(quickens.maximum, Math.max(quickens.minimum, amplitude)) : 1);
  if (last.value !== 0 && last.at >= interval * (1 - spread))
    return { field: "beat", expected: "a beat that comes to rest inside its interval" };

  const steps: IStep[] = [];
  // How far the drawn intervals have moved the beats, in intervals.
  let drift: number = 0;
  for (let i = 0; i < (sizes?.length ?? Infinity); ++i) {
    const start: number = interval * (first + i + drift);
    const moved: number = spread > 0 ? spread * (2 * random!.float(i) - 1) : 0;
    const whole: readonly IKey[] = last.value === 0
      ? keys
      : [...keys, { at: interval * (1 + moved), value: 0 }];
    if (start + whole.at(-1)!.at > duration + ROUNDING) break;
    // The part of the last beat that has not begun gives way to this one, which
    // goes on from the value that the running part comes to.
    let standing: number = 0;
    while (steps.length && steps.at(-1)!.start >= start)
      standing -= steps.pop()!.change;
    const size: number = sizes?.[i] ?? 1;
    steps.push(
      ...layKeys(whole.map(({ at, value }) => ({ at, value: size * value })), start, standing),
    );
    drift += moved;
  }
  return steps;
}

export namespace pulseSteps {
  export interface IRefusal {
    readonly field: string;
    readonly expected: string;
  }
}

/** Seconds by which rounding may put a key past the end that it just meets. */
const ROUNDING: number = 1e-9;

interface IKey {
  readonly at: number;
  readonly value: number;
}

function inOrder(keys: readonly IKey[]): boolean {
  return keys.length > 0 &&
    keys[0]!.at >= 0 &&
    keys.every(({ at }, i) => i === 0 || at > keys[i - 1]!.at);
}

/** Whether a first key would take the value from rest in no time. */
function leaps({ at, value }: IKey): boolean {
  return at === 0 && value !== 0;
}

/** Step through the keys, which count from `start`, from the value that stands there. */
function layKeys(
  keys: readonly IKey[],
  start: number,
  standing: number,
): IStep[] {
  const steps: IStep[] = [];
  let from: IKey = { at: 0, value: standing };
  for (const key of keys) {
    if (key.at === 0) continue;
    if (key.value !== from.value)
      steps.push({ start: start + from.at, end: start + key.at, change: key.value - from.value });
    from = key;
  }
  return steps;
}
