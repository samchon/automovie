import {
  AutoMovieGeometryCounterRandomOperations as Draw,
  AutoMovieGeometryRandom as Random,
} from "@automovie/geometry";
import type { IAutoMovieRandom } from "@automovie/interface";

import type { ISpokenPhrase } from "../human-speech/ISpokenPhrase";
import type { IBlink } from "./IBlink";
import type { IGazeShift } from "./IGazeShift";

/**
 * Seconds a blink takes to close, to stay closed and to reopen, each drawn
 * evenly from its range. The ranges are authored around the 7 to 9 frames at 30
 * a second, most of them reopening, that Trutoiu et al. 2011, ACM Trans. Appl.
 * Percept. 8(3):17 measured.
 */
const CLOSING: readonly [number, number] = [0.06, 0.09];
const SHUT: readonly [number, number] = [0.01, 0.03];
const REOPENING: readonly [number, number] = [0.12, 0.2];

/** The mean of the whole, taken from the mean time between two blinks. */
const BLINK_SECONDS: number = [CLOSING, SHUT, REOPENING].reduce(
  (sum, [a, b]) => sum + (a + b) / 2,
  0,
);

/**
 * The spread of the logarithm of the time between two blinks, from the
 * coefficient of variation 0.77 that Johnston et al. 2013, PLoS ONE 8:e54690
 * report for adults: `sqrt(ln(1 + 0.77^2))`.
 */
const LOG_VARIANCE: number = Math.log(1 + 0.77 * 0.77);

/**
 * How often a shift of gaze brings a blink. Evinger et al. 1994, Exp. Brain Res.
 * 100:337 found one with 97 percent of the shifts beyond 33 degrees; the least
 * shift and its share are authored, and the share grows evenly between them.
 */
const COUPLED: { readonly from: number; readonly to: number; readonly least: number; readonly most: number } =
  { from: 20, to: 33, least: 0.65, most: 0.97 };

/** Seconds from the start of the shift to the start of its blink. */
const COUPLED_DELAY: readonly [number, number] = [0.01, 0.03];

/**
 * Draw the blinks of one window, in time order and never two at once. A blink
 * that a shift of gaze brings comes first, and a spontaneous one that would
 * meet it, or closed lids, is left out. A spontaneous one that waits for a pause
 * starts as the phrase ends, and one held back starts with the next shift. The
 * second of a double falls as the first ends. Every blink lies whole in the
 * window.
 */
export function scheduleBlinks(props: scheduleBlinks.IProps): IBlink[] {
  const { start, end, rate, coupled: brings, doubled, held, shifts, phrases, waiting, seed, closed } = props;
  const random: IAutoMovieRandom = Random.createRandom(seed);
  function blink(from: number, draws: IAutoMovieRandom, index: number): IBlink {
    function take([a, b]: readonly [number, number], k: number): number {
      return a + (b - a) * draws.float(3 * index + k);
    }
    const shut: number = from + take(CLOSING, 0);
    const opening: number = shut + take(SHUT, 1);
    return {
      start: from,
      closed: shut,
      opening,
      end: opening + take(REOPENING, 2),
    };
  }
  function free(item: IBlink, others: readonly IBlink[]): boolean {
    return item.start >= start && item.end <= end && !closed(item) &&
      !others.some((other) => item.start < other.end && other.start < item.end);
  }
  /** The second itself when nothing is spoken then, or the end of what is. */
  function pauseFrom(second: number): number {
    let at: number = second;
    for (const phrase of phrases)
      if (at >= phrase.start && at < phrase.end) at = phrase.end;
    return at;
  }

  const coupled: IBlink[] = [];
  const shiftDraws: IAutoMovieRandom = random.stream("shift");
  const shiftShape: IAutoMovieRandom = random.stream("shiftShape");
  if (brings) for (const [i, { onset, degrees }] of shifts.entries()) {
    if (degrees < COUPLED.from) continue;
    const u: number = Math.min(
      1,
      (degrees - COUPLED.from) / (COUPLED.to - COUPLED.from),
    );
    if (
      shiftDraws.float(2 * i) >=
      COUPLED.least + (COUPLED.most -
      COUPLED.least) * u
    )
      continue;
    const [a, b] = COUPLED_DELAY;
    const item: IBlink = blink(
      onset + a + (b - a) * shiftDraws.float(2 * i + 1),
      shiftShape,
      i,
    );
    if (free(item, coupled)) coupled.push(item);
  }

  const own: IBlink[] = [];
  if (rate !== undefined) {
    const gaps: IAutoMovieRandom = random.stream("gap");
    const shape: IAutoMovieRandom = random.stream("shape");
    const mean: number = Math.log(60 / rate - BLINK_SECONDS * (1 + doubled)) -
      LOG_VARIANCE / 2;
    function normal(i: number): number {
      return Draw.drawNormal(1 - gaps.float(2 * i), gaps.float(2 * i + 1))[0];
    }
    // The window opens inside a running gap. Longer gaps are met more often, by
    // their length, and the opening lies anywhere in the one it meets.
    let from: number = start + gaps.stream("first").float(0) *
      Math.exp(mean + LOG_VARIANCE + Math.sqrt(LOG_VARIANCE) * normal(0));
    const patience: IAutoMovieRandom = random.stream("wait");
    const load: IAutoMovieRandom = random.stream("load");
    const pairs: IAutoMovieRandom = random.stream("double");
    const secondShape: IAutoMovieRandom = random.stream("doubleShape");
    for (let i = 1; from < end; ++i) {
      let at: number = patience.float(i) < waiting(from)
        ? pauseFrom(from)
        : from;
      if (load.float(2 * i) < held) {
        const next: IGazeShift | undefined = shifts.find(
          ({ onset }) => onset >= from,
        );
        if (!next) {
          from += Math.exp(mean + Math.sqrt(LOG_VARIANCE) * normal(i));
          continue;
        }
        const [a, b] = COUPLED_DELAY;
        at = next.onset + a + (b - a) * load.float(2 * i + 1);
      }
      const item: IBlink = blink(at, shape, i);
      const second: IBlink | null = pairs.float(i) < doubled
        ? blink(item.end, secondShape, i)
        : null;
      if (free(item, coupled)) {
        own.push(item);
        if (second && free(second, coupled)) own.push(second);
      }
      from =
        (second ??
        item).end + Math.exp(mean + Math.sqrt(LOG_VARIANCE) * normal(i));
    }
  }
  return [...coupled, ...own].sort((a, b) => a.start - b.start);
}

export namespace scheduleBlinks {
  export interface IProps {
    readonly start: number;
    readonly end: number;

    /** Spontaneous blinks a minute; none when absent. */
    readonly rate?: number;

    /** Whether a shift of gaze may bring a blink. */
    readonly coupled: boolean;

    /** The share of the spontaneous blinks that a second one follows at once. */
    readonly doubled: number;

    /** The share of the spontaneous blinks that wait for the next shift of gaze. */
    readonly held: number;

    /** The shifts of gaze, in time order. */
    readonly shifts: readonly IGazeShift[];

    /** What the performer says, in time order; empty when they say nothing. */
    readonly phrases: readonly ISpokenPhrase[];

    /** The share of the spontaneous blinks at a second that wait for the end of a phrase. */
    waiting(second: number): number;

    /** The window's own stream. */
    readonly seed: string;

    /** Whether the face already closes the eyes during a blink. */
    closed(blink: IBlink): boolean;
  }

  /** The most single blinks a minute that leave the lids open between them. */
  export const FASTEST: number = 60 / BLINK_SECONDS;
}
