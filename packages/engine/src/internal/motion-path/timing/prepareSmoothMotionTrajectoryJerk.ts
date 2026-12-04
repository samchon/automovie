import type { IAutoMovieSpeedProfile } from "@automovie/interface";

import type { IMotionTrajectoryJerkState } from "./IMotionTrajectoryJerkState";
import type { ISmoothedMotionTrajectory } from "./ISmoothedMotionTrajectory";
import { AutoMovieEngineKeyframeSearch } from "../../../math/AutoMovieEngineKeyframeSearch";

/**
 * Average a profile that starts and ends at rest over a trailing window.
 */
export function prepareSmoothMotionTrajectoryJerk(
  profile: IAutoMovieSpeedProfile.IProfile,
  window: number,
): ISmoothedMotionTrajectory {
  const phases: readonly IAutoMovieSpeedProfile.IPhase[] = profile.phases;
  if (window === 0)
    return {
      window,
      end: profile.end + window,
      at: (t: number): IMotionTrajectoryJerkState => ({ ...profile.at(t), jerk: 0 }),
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
  function at(t: number): IMotionTrajectoryJerkState {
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

/**
 * One phase's start second, its distance integral by seconds into it, and the
 * integral before it.
 */
interface IArea {
  start: number;
  area: (span: number) => number;
  before: number;
}

/**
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
