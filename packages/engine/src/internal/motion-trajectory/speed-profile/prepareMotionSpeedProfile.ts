import type { IAutoMovieSpeedProfile } from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../../../math/AutoMovieEngineKeyframeSearch";

/** Solve the phase layout before exposing the speed profile and its inverse. */
export function prepareMotionSpeedProfile(
  props: IAutoMovieSpeedProfile.IProps,
): IAutoMovieSpeedProfile.IProfile {
  function fail(what: string): never {
    throw new Error(`speedProfile: ${what}`);
  }
  const admitRate = (name: string, rate: number | undefined): void => {
    if (rate !== undefined && rate <= 0)
      fail(`${name} ${rate} is not positive`);
  };
  admitRate("acceleration", props.acceleration);
  admitRate("deceleration", props.deceleration);
  // A rate is read only by a stretch that changes speed; one that needs a missing rate fails there.
  const prepareRate =
    (name: string, rate: number | undefined): ((k: number) => number) =>
    (k: number): number =>
      rate ??
      fail(`stretch ${k} changes speed, which needs the profile's ${name}`);
  const accelerationFor: (k: number) => number = prepareRate(
    "acceleration",
    props.acceleration,
  );
  const decelerationFor: (k: number) => number = prepareRate(
    "deceleration",
    props.deceleration,
  );
  if (props.speed < 0) fail(`the start speed ${props.speed} is negative`);

  const phases: IAutoMovieSpeedProfile.IPhase[] = [];
  const stretches: IAutoMovieSpeedProfile.IStretch[] = [];
  let t: number = props.start;
  let s: number = 0;
  let v: number = props.speed;
  for (const [k, stretch] of props.stretches.entries()) {
    const end: number = stretch.speed;
    if (end < 0) fail(`stretch ${k}'s speed ${end} is negative`);
    if (stretch.kind === "seconds") {
      // One constant rate from the entry speed to the mark over the stated time.
      const duration: number = stretch.duration;
      if (duration <= 0)
        fail(`stretch ${k}'s duration ${duration} is not positive`);
      const change: number = (end - v) / duration;
      if (change > 0 && change > accelerationFor(k))
        fail(
          `stretch ${k} speeds up at ${change} m/s squared, past the acceleration ${props.acceleration}`,
        );
      if (change < 0 && -change > decelerationFor(k))
        fail(
          `stretch ${k} slows at ${-change} m/s squared, past the deceleration ${props.deceleration}`,
        );
      const to: number = s + ((v + end) * duration) / 2;
      phases.push({
        start: t,
        end: t + duration,
        from: s,
        to,
        speed: v,
        acceleration: change,
        anchor: "start",
        stretch: k,
      });
      stretches.push({
        start: t,
        end: t + duration,
        from: s,
        to,
        peak: Math.max(v, end),
        up: change > 0 ? duration : 0,
        level: change === 0 ? duration : 0,
        down: change < 0 ? duration : 0,
      });
      t += duration;
      s = to;
      v = end;
      continue;
    }

    // A distance stretch: accelerate toward the cap, hold, brake onto the mark.
    const length: number = stretch.length;
    const cap: number = stretch.cap;
    if (length <= 0) fail(`stretch ${k}'s length ${length} is not positive`);
    if (cap <= 0 || cap < v || cap < end)
      fail(
        `stretch ${k}'s cap ${cap} is not positive or lies below its entry ${v} or its mark ${end}`,
      );
    // A stretch entered at its cap never speeds up and one that ends at it never slows; each reads only the rate it uses, and its peak is its cap.
    const rises: boolean = v < cap;
    const falls: boolean = end < cap;
    // A rate the stretch does not use still labels its empty phase when given, so a profile with both rates lays as it always has.
    const a: number = rises ? accelerationFor(k) : (props.acceleration ?? 0);
    const b: number = falls ? decelerationFor(k) : (props.deceleration ?? 0);
    const highest: number = rises ? Math.sqrt(v * v + 2 * a * length) : v;
    const lowest: number = falls
      ? Math.sqrt(Math.max(0, v * v - 2 * b * length))
      : v;
    if (end < lowest || end > highest)
      fail(
        `stretch ${k}'s mark ${end} lies outside the ${lowest} to ${highest} m/s its length reaches`,
      );
    const peak: number =
      rises && falls
        ? Math.min(
            cap,
            Math.sqrt(
              (2 * length * a * b + b * v * v + a * end * end) / (a + b),
            ),
          )
        : cap;
    const up: number = rises ? (peak - v) / a : 0;
    const down: number = falls ? (peak - end) / b : 0;
    const upDistance: number = ((v + peak) * up) / 2;
    const downDistance: number = ((peak + end) * down) / 2;
    const level: number = (length - upDistance - downDistance) / peak;
    const finish: number = s + length;
    const cruising: number = t + up;
    const braking: number = cruising + level;
    phases.push(
      {
        start: t,
        end: cruising,
        from: s,
        to: s + upDistance,
        speed: v,
        acceleration: a,
        anchor: "start",
        stretch: k,
      },
      {
        start: cruising,
        end: braking,
        from: s + upDistance,
        to: finish - downDistance,
        speed: peak,
        acceleration: 0,
        anchor: "start",
        stretch: k,
      },
      {
        start: braking,
        end: braking + down,
        from: finish - downDistance,
        to: finish,
        speed: end,
        acceleration: -b,
        anchor: "end",
        stretch: k,
      },
    );
    stretches.push({
      start: t,
      end: braking + down,
      from: s,
      to: finish,
      peak,
      up,
      level,
      down,
    });
    t = braking + down;
    s = finish;
    v = end;
  }

  const length: number = s;
  const first: number = props.start;
  const last: number = t;
  const moving: readonly IMoving[] = phases.map(prepareMoving);
  const arrivals: readonly ((distance: number) => number)[] =
    phases.map(prepareArrival);
  const inTime: IReaching = reachingPhases(
    phases.map(({ end }: IAutoMovieSpeedProfile.IPhase): number => end),
  );
  const inDistance: IReaching = reachingPhases(
    phases.map(({ to }: IAutoMovieSpeedProfile.IPhase): number => to),
  );
  const phaseAfter: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      inTime.ends.length,
      (index: number): number => inTime.ends[index]!,
    );
  const phaseReaching: (distance: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      inDistance.ends.length,
      (index: number): number => inDistance.ends[index]!,
    );
  function at(t: number): IAutoMovieSpeedProfile.IState {
    // Held at the start before the first second, then moving at the start speed from it.
    if (t < first) return { distance: 0, speed: 0, acceleration: 0 };
    if (phases.length === 0 || t === first)
      return { distance: 0, speed: props.speed, acceleration: 0 };
    const clamped: number = Math.min(last, t);
    // The last second is the last phase's that reaches it.
    const index: number =
      inTime.phases[
        Math.min(inTime.phases.length - 1, phaseAfter(clamped))
      ]!;
    return {
      ...moving[index]!(clamped),
      acceleration: t > last ? 0 : phases[index]!.acceleration,
    };
  }
  function when(distance: number): number {
    const d: number = Math.max(0, Math.min(length, distance));
    const index: number | undefined = inDistance.phases[phaseReaching(d)];
    if (index === undefined) return phases.length === 0 ? first : last;
    return arrivals[index]!(d);
  }
  return {
    phases,
    stretches,
    start: first,
    end: last,
    length,
    peak: stretches.reduce(
      (most: number, stretch: IAutoMovieSpeedProfile.IStretch): number =>
        Math.max(most, stretch.peak),
      props.speed,
    ),
    at,
    when,
  };
}

/**
 * The phases that reach a new maximum and their endpoints: a hold repeats an
 * endpoint, and roundoff can make a nominally empty cruise end before its
 * acceleration phase.
 */
function reachingPhases(all: readonly number[]): IReaching {
  const ends: number[] = [];
  const phases: number[] = [];
  for (const [index, end] of all.entries()) {
    const previous: number | undefined = ends[ends.length - 1];
    if (Number.isNaN(end) || (previous !== undefined && end <= previous))
      continue;
    ends.push(end);
    phases.push(index);
  }
  return { ends, phases };
}

/**
 * Increasing endpoints and the phase that reaches each.
 */
interface IReaching {
  ends: readonly number[];
  phases: readonly number[];
}

/**
 * Distance and speed inside one phase at a second.
 */
interface IMoving {
  (t: number): Omit<IAutoMovieSpeedProfile.IState, "acceleration">;
}

/**
 * A reader of the distance and speed inside a phase. Braking is read back from
 * where the phase ends: its speed there is `speed`, its rate minus
 * `acceleration`.
 */
function prepareMoving(phase: IAutoMovieSpeedProfile.IPhase): IMoving {
  if (phase.anchor === "end") {
    const rate: number = -phase.acceleration;
    return (t: number): Omit<IAutoMovieSpeedProfile.IState, "acceleration"> => {
      const left: number = phase.end - t;
      return {
        distance: phase.to - (phase.speed * left + (rate * left * left) / 2),
        speed: phase.speed + rate * left,
      };
    };
  }
  return (t: number): Omit<IAutoMovieSpeedProfile.IState, "acceleration"> => {
    const into: number = t - phase.start;
    return {
      distance:
        phase.from +
        phase.speed * into +
        (phase.acceleration * into * into) / 2,
      speed: phase.speed + phase.acceleration * into,
    };
  };
}

/**
 * A reader of the second a distance inside a phase is reached.
 */
function prepareArrival(
  phase: IAutoMovieSpeedProfile.IPhase,
): (distance: number) => number {
  if (phase.to === phase.from) return (): number => phase.start;
  if (phase.anchor === "end") {
    const rate: number = -phase.acceleration;
    const twice: number = 2 * rate;
    const square: number = phase.speed * phase.speed;
    return phase.speed === 0
      ? (distance: number): number =>
          phase.end - Math.sqrt((2 * (phase.to - distance)) / rate)
      : (distance: number): number => {
          const left: number = phase.to - distance;
          return (
            phase.end -
            (2 * left) / (phase.speed + Math.sqrt(square + twice * left))
          );
        };
  }
  if (phase.acceleration === 0)
    return (distance: number): number =>
      phase.start + (distance - phase.from) / phase.speed;
  if (phase.speed === 0)
    return (distance: number): number =>
      phase.start +
      Math.sqrt((2 * (distance - phase.from)) / phase.acceleration);
  const square: number = phase.speed * phase.speed;
  const twice: number = 2 * phase.acceleration;
  return (distance: number): number => {
    const into: number = distance - phase.from;
    return (
      phase.start +
      (2 * into) /
        (phase.speed + Math.sqrt(Math.max(0, square + twice * into)))
    );
  };
}
