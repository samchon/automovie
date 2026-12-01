import type {
  AutoMovieMotionHumanTimingPause,
  IAutoMovieMotionHumanTiming,
  IAutoMovieMotionHumanTimingSpanSource,
  IAutoMovieMotionPhraseDurations,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * The time of a movement to a place, by the rule the place asks for.
 * Parameter distance: Metres travelled.
 * Parameter place: Whether the place is solid, and its width when it has one.
 * Returns: Seconds.
 */
export function motionHumanTiming(
  distance: number,
  place: IAutoMovieMotionHumanTiming.IOfPlace,
): number {
  return place.solid && place.width !== undefined
    ? humanTimingAimed(distance, place.width)
    : humanTimingTransport(distance);
}

/*
 * How long an effector takes to travel a distance.
 *
 * Two rules, and which one a movement takes:
 *
 * - humanTimingTransport: a movement in free space (a
 *   gesture's preparation, a hand to a rest place, a retraction) lasts `0.25 +
 *   0.5 D` seconds for `D` metres. Provisional: a gesture's preparation lasts a
 *   few tenths of a second and reaching time grows with distance (Fitts 1954).
 * - humanTimingAimed: a movement that must stop on a
 *   target of a given width lasts `a + b lg A + c W` for an amplitude `A` in
 *   millimetres and a width `W`, the two-factor model McIntosh, Mon-Williams
 *   and Tresilian (2018, J. Exp. Psychol. Hum. Percept. Perform. 44:1022,
 *   table
 *
 *   1. Fitted to reach-to-grasp times, with a = -306.07 ms, b = 297.27 ms per decade
 *        and c = 0.65 ms per millimetre (r^2 = 0.97). Amplitudes below the
 *        study's shortest (170 mm) take its value, since the fit is not valid
 *        there.
 *
 * motionHumanTiming.of chooses: a place that is solid and has a
 * width is aimed at, any other is travelled to.
 */
/*
 * The free-space rule's time at no distance, seconds (provisional).
 */
export const HUMAN_TIMING_BASE: number = 0.25;

/*
 * The free-space rule's seconds per metre (provisional).
 */
export const HUMAN_TIMING_RATE: number = 0.5;

/*
 * McIntosh et al. 2018 two-factor intercept, seconds.
 */
export const HUMAN_TIMING_INTERCEPT: number = -0.30607;

/*
 * McIntosh et al. 2018 amplitude slope, seconds per decade of millimetres.
 */
export const HUMAN_TIMING_AMPLITUDE: number = 0.29727;

/*
 * McIntosh et al. 2018 width slope, seconds per metre (0.65 ms per mm).
 */
export const HUMAN_TIMING_WIDTH: number = 0.65;

/*
 * The shortest amplitude the fit was measured at, metres.
 */
export const HUMAN_TIMING_SHORTEST: number = 0.17;

/*
 * The time of a movement in free space.
 * Parameter distance: Metres travelled.
 * Returns: Seconds.
 */
export function humanTimingTransport(distance: number): number {
  return HUMAN_TIMING_BASE + HUMAN_TIMING_RATE * Math.max(0, distance);
}

/*
 * The time of a movement that stops on a target.
 * Parameter distance: Metres travelled.
 * Parameter width: The target's width across the grip or the touch, metres; 0 for
 * a point.
 * Returns: Seconds.
 */
export function humanTimingAimed(distance: number, width: number): number {
  return (
    HUMAN_TIMING_INTERCEPT +
    HUMAN_TIMING_AMPLITUDE * Math.log10(1000 * Math.max(HUMAN_TIMING_SHORTEST, distance)) +
    HUMAN_TIMING_WIDTH * Math.max(0, width)
  );
}

/*
 * The pauses of AutoMovieMotionHumanTimingPause, as data.
 */
export const HUMAN_TIMING_PAUSE_NAMES = [
  "none",
  "brief",
  "beat",
  "long",
] as const satisfies readonly NonNullable<AutoMovieMotionHumanTimingPause>[];

/*
 * The seconds of each pause (provisional): `none` is no time, `brief` 0.15
 * (an interrupt's smooth blend), `beat` 0.4 (one swing of the `wave` gesture
 * and the flinch's return), `long` 0.8 (the hold of a posture gesture such as
 * `slump`).
 */
export const HUMAN_TIMING_PAUSES: Readonly<
  Record<AutoMovieMotionHumanTimingPause, number>
> = {
  none: 0,
  brief: 0.15,
  beat: 0.4,
  long: 0.8,
};

/*
 * The seconds of a span.
 * Parameter input: The span, on any rung.
 * Returns: Seconds.
 * When a scale lies outside [0.5, 1.5], explicit seconds are negative, or
 * an explicit source is empty.
 */
export function humanTimingSeconds(input: IAutoMovieMotionHumanTiming.Span): number {
  const span: IAutoMovieMotionHumanTimingSpanSource = admitSpan(input);
  switch (span.type) {
    case "pause":
      return HUMAN_TIMING_PAUSES[span.pause];
    case "travel":
      return span.width === undefined
        ? humanTimingTransport(span.distance)
        : humanTimingAimed(span.distance, span.width);
    case "scaledPause":
      AutoMovieMotionHumanRefusal.Bound.within("pause.scale", span.scale, 0.5, 1.5);
      return HUMAN_TIMING_PAUSES[span.pause] * span.scale;
    case "seconds":
      if (span.source.trim() === "")
        throw new Error("Explicit seconds state their source");
      AutoMovieMotionHumanRefusal.Bound.least("seconds", span.seconds, 0, "s");
      return span.seconds;
  }
}

/*
 * The action clock's phrase of a set of roles.
 * Parameter roles: The phases by role.
 * Returns: The phrase, in seconds; a hold or a decay left out stays out.
 * When a span is refused by `seconds`.
 */
export function humanTimingPhrase(
  roles: IAutoMovieMotionHumanTiming.IRoles,
): IAutoMovieMotionPhraseDurations {
  return {
    prepare: humanTimingSeconds(roles.prepare),
    ...(roles.wait !== undefined ? { wait: humanTimingSeconds(roles.wait) } : {}),
    attack: humanTimingSeconds(roles.attack),
    ...(roles.follow !== undefined ? { follow: humanTimingSeconds(roles.follow) } : {}),
    ...(roles.hold !== undefined ? { hold: humanTimingSeconds(roles.hold) } : {}),
    retract: humanTimingSeconds(roles.retract),
  };
}

/*
 * The tagged source of a span. A pause name is the pause shorthand, and the
 * untagged spans predate the tag; the type gives each saved form the others'
 * fields as `never`, so its own field tells them apart.
 */
function admitSpan(
  input: IAutoMovieMotionHumanTiming.Span,
): IAutoMovieMotionHumanTimingSpanSource {
  if (typeof input === "string") return { type: "pause", pause: input };
  if (input.type !== undefined) return input;
  if (input.pause !== undefined)
    return { type: "scaledPause", pause: input.pause, scale: input.scale };
  if (input.distance !== undefined)
    return {
      type: "travel",
      distance: input.distance,
      ...(input.width === undefined ? {} : { width: input.width }),
    };
  return { type: "seconds", seconds: input.seconds, source: input.source };
}
