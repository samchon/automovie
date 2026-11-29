import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { motionClock } from "../compose/internal/motionClock";
import { motionHumanTiming } from "../compose/internal/motionHumanTiming";
import { motionManner } from "../compose/internal/motionManner";

/**
 * Lays out the phases of a hand's reach to a contact and back on one action
 * clock, at the performer's manner.
 *
 * The phases are the clock's own phrase: a wait, then the approach to the
 * contact, a hold on it and the release back. Every moving channel of a law
 * reads its progress from the same phases, so the arm, the fingers and a held
 * prop move on the same instants, and a partner or an interrupt reads the
 * same names (`approach`, `contact`, `release`, or the phrase's own
 * `strokeStart`, `stroke`, `strokeEnd`).
 *
 * A length may be seconds or an aimed movement (`IAutoMovieMotionHumanPhases.IAimed`),
 * which takes the time of a movement that stops on a target of that size by
 * Fitts's law, the travel bound the arm planner judges. The performer's
 * manner then varies each moving phase by skill and seed, keeps the wait and
 * the hold as given, and never makes an aimed phase shorter than its aimed
 * time. Progress between two instants is minimum-jerk (Flash and Hogan 1985).
 */
export namespace AutoMovieMotionHumanPhases {
  /**
   * Lays out the phases of one reach to a contact and back.
   *
   * The release takes the approach's length when absent; the wait and the
   * hold are none when absent. Seconds are measured from the action's start.
   *
   * @param context The action's context, whose performer, manner draws and
   *   tempo time the moving phases.
   * @param spec The phases.
   * @returns The phases on one clock.
   * @throws {Error} When the phases have no length at all.
   */
  export function of(
    context: IAutoMovieMotionHumanActionContext,
    spec: IAutoMovieMotionHumanPhases.ISpec,
  ): IAutoMovieMotionHumanPhases {
    const approach: number = seconds(spec.approach);
    const release: number = seconds(spec.release ?? spec.approach);
    const least: Record<string, number> = {};
    // An aimed phase keeps its aimed time as the manner's least: the phrase's
    // `strokeStart` opens the approach and its `relax` the release.
    if (typeof spec.approach !== "number") least.strokeStart = approach;
    if (typeof (spec.release ?? spec.approach) !== "number")
      least.relax = release;
    const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
      context,
      spec.manner,
    );
    const clock: IAutoMovieMotionClock = motionManner.time(
      motionClock.phrase({
        prepare: spec.wait ?? 0,
        attack: approach,
        follow: spec.hold ?? 0,
        retract: release,
      }),
      modifiers,
      { holds: ["start", "stroke"], least },
    );
    return {
      clock,
      duration: clock.duration,
      at: (instant: IAutoMovieMotionHumanPhases.Instant): number =>
        clock.at(INSTANTS[instant]),
      share: (
        from: IAutoMovieMotionHumanPhases.Instant,
        to: IAutoMovieMotionHumanPhases.Instant,
        at: number,
      ): number => clock.progress(INSTANTS[from], INSTANTS[to], at),
      linear: (
        from: IAutoMovieMotionHumanPhases.Instant,
        to: IAutoMovieMotionHumanPhases.Instant,
        at: number,
      ): number => clock.linear(INSTANTS[from], INSTANTS[to], at),
      events: (): IAutoMovieMotionEvent[] => {
        const events: IAutoMovieMotionEvent[] = clock.events();
        return [
          ...events,
          ...ALIASES.flatMap(
            (
              name: IAutoMovieMotionHumanPhases.Instant,
            ): IAutoMovieMotionEvent[] =>
              events
                .filter(
                  (event: IAutoMovieMotionEvent): boolean =>
                    event.name === INSTANTS[name],
                )
                .map(
                  (event: IAutoMovieMotionEvent): IAutoMovieMotionEvent => ({
                    ...event,
                    name,
                  }),
                ),
          ),
        ];
      },
    };
  }
}

/*
 * A length's seconds: as given, or the time of an aimed movement.
 */
function seconds(length: IAutoMovieMotionHumanPhases.Length): number {
  return typeof length === "number"
    ? length
    : motionHumanTiming.aimed(length.reach, length.target);
}

/*
 * Each phase instant's name on the clock's phrase: the approach is its
 * attack, the contact its stroke and the release its retraction, whose
 * `relax` falls at `strokeEnd` with no hold after the contact's.
 */
const INSTANTS: Readonly<Record<IAutoMovieMotionHumanPhases.Instant, string>> =
  {
    start: motionClock.START,
    approach: "strokeStart",
    contact: "stroke",
    release: "strokeEnd",
    end: motionClock.END,
  };

/*
 * The phase instants named as events beside the phrase's own.
 */
const ALIASES: readonly IAutoMovieMotionHumanPhases.Instant[] = [
  "approach",
  "contact",
  "release",
];
