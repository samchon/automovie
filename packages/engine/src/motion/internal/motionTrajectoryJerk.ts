import type { IAutoMovieSpeedProfile } from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../../math/AutoMovieEngineKeyframeSearch";

/*
 * A trajectory's speed profile with its jerk capped: the trapezoid profile's
 * distance averaged over the trailing window `τ`, in closed form.
 *
 * Averaging an acceleration-limited profile over a window of `τ` seconds, a
 * moving-average FIR filter with unit gain, ramps every step of its
 * acceleration linearly over `τ`, so the acceleration is continuous and the
 * jerk at a step of `Δa` is `Δa / τ`, and it keeps every distance covered
 * (Olabi et al., and Besset and Béarée, FIR filter-based online jerk-
 * constrained trajectory generation, Control Engineering Practice 66:169-180,
 * 2017, https://sam.ensam.eu/bitstream/10985/11974/1/LSIS_CEP_2017_BEAREE.pdf).
 * On a rest-to-rest move it is the seven-segment double S. The window is
 * trailing, so the entity still sets off at the trajectory's start; it comes to
 * rest `τ` after the trapezoid would. Distance is the difference of the
 * trapezoid's distance integral `S` across the window, divided by `τ`; speed,
 * acceleration and jerk are the same of distance, speed and acceleration. `S`
 * is a cubic per phase, prefixed once.
 */
export namespace motionTrajectoryJerk {
  /* The averaged profile. */
  export interface ISmoothed {
    /* The window, seconds. */
    window: number;

    /* The second of the film's clock the entity comes to rest. */
    end: number;

    /* The state at a second of the film's clock. */
    at(t: number): IState;

    /* The first second of the film's clock a distance is reached. */
    when(distance: number): number;
  }

  /* The averaged state, with its jerk: the acceleration's step over the window. */
  export interface IState extends IAutoMovieSpeedProfile.IState {
    jerk: number;
  }

  /*
   * The window a jerk cap asks of a profile: its greatest step of
   * acceleration, at rest before and after it, over the cap.
   */
  export function window(
    profile: IAutoMovieSpeedProfile.IProfile,
    jerk: number,
  ): number {
    let previous: number = 0;
    let step: number = 0;
    for (const phase of profile.phases) {
      step = Math.max(step, Math.abs(phase.acceleration - previous));
      previous = phase.acceleration;
    }
    step = Math.max(step, Math.abs(previous));
    return step / jerk;
  }

  /*
   * Average a profile that starts and ends at rest over a trailing window.
   */
  export function prepareSmooth(
    profile: IAutoMovieSpeedProfile.IProfile,
    window: number,
  ): ISmoothed {
    const phases: readonly IAutoMovieSpeedProfile.IPhase[] = profile.phases;
    if (window === 0)
      return {
        window,
        end: profile.end + window,
        at: (t: number): IState => ({ ...profile.at(t), jerk: 0 }),
        when: (distance: number): number =>
          profile.when(Math.min(profile.length, Math.max(0, distance))),
      };
    // Each phase's distance integral over its first seconds, and the one before
    // it, from its speed at its start.
    const laid: IArea[] = [];
    let total: number = 0;
    for (const phase of phases) {
      const area: (span: number) => number = prepareArea(
        phase,
        phase.anchor === "start"
          ? phase.speed
          : phase.speed - phase.acceleration * (phase.end - phase.start),
      );
      laid.push({ start: phase.start, area, before: total });
      total += area(phase.end - phase.start);
    }
    // The phase holding a second: the last whose start is at or before it.
    const locate: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareSegment(
        phases.length + 1,
        (index: number): number => phases[index]!.start,
        "next",
      );
    const integral: (t: number) => number =
      phases.length === 0
        ? (): number => 0
        : (t: number): number => {
            if (t <= profile.start) return 0;
            if (t >= profile.end)
              return total + profile.length * (t - profile.end);
            const k: number = locate(t);
            const found: IArea = laid[k]!;
            return found.before + found.area(t - found.start);
          };
    const end: number = profile.end + window;
    function at(t: number): IState {
      if (t <= profile.start)
        return { distance: 0, speed: 0, acceleration: 0, jerk: 0 };
      if (t >= end)
        return { distance: profile.length, speed: 0, acceleration: 0, jerk: 0 };
      // The trapezoid rests at its start before it and at its end after it,
      // which its own `at` gives, so its states are read across the window.
      const here: IAutoMovieSpeedProfile.IState = profile.at(t);
      const back: IAutoMovieSpeedProfile.IState = profile.at(t - window);
      return {
        distance: Math.min(
          profile.length,
          Math.max(0, (integral(t) - integral(t - window)) / window),
        ),
        speed: (here.distance - back.distance) / window,
        acceleration: (here.speed - back.speed) / window,
        jerk: (here.acceleration - back.acceleration) / window,
      };
    }
    return {
      window,
      end,
      at,
      when: (distance: number): number => {
        const goal: number = Math.min(profile.length, Math.max(0, distance));
        if (goal <= 0) return profile.start;
        // A distance the trapezoid comes to rest at is reached exactly a window
        // after it arrives: the average approaches it as a cubic, which a
        // search would stop short of by rounding.
        const arrival: number = profile.when(goal);
        if (arrival > profile.start && profile.at(arrival).speed === 0)
          return arrival + window;
        let low: number = profile.start;
        let high: number = end;
        for (let step: number = 0; step < 1100; ++step) {
          const middle: number = low + (high - low) / 2;
          if (middle === low || middle === high) break;
          if (at(middle).distance < goal) low = middle;
          else high = middle;
        }
        return high;
      },
    };
  }
}

/*
 * One phase's start second, its distance integral by seconds into it, and the
 * integral before it.
 */
interface IArea {
  start: number;
  area: (span: number) => number;
  before: number;
}

/*
 * The distance integral over the first `span` seconds of a phase:
 * `from Δ + v0 Δ² / 2 + a Δ³ / 6`.
 */
function prepareArea(
  phase: IAutoMovieSpeedProfile.IPhase,
  speed: number,
): (span: number) => number {
  return (span: number): number =>
    phase.from * span +
    (speed * span * span) / 2 +
    (phase.acceleration * span * span * span) / 6;
}

