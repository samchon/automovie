import type {
  IAutoMovieMotionCycle,
  IAutoMovieSpeedProfile,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../../math/AutoMovieEngineKeyframeSearch";

/*
 * Turns of a cycle that advances one stride per stride length along a speed
 * profile, `turns = ∫ ds / L(v)`, in closed form.
 *
 * The stride table makes `L` piecewise affine in speed, and every phase of the
 * speed profile has a constant acceleration `a`, so speed is monotone within a
 * phase and `ds = v dt = v dv / a`. Splitting a phase where its speed crosses
 * a table row leaves pieces on which `L = L0 + c v`, and there
 *
 *   ∫ v dv / (a (L0 + c v)) = (1 / a) [v0 δ / w + L0 δ^2 g(u) / w^2],
 *
 * with `δ = v1 - v0`, `w = L(v0)`, `u = c δ / w` and `g(u) = (u - log(1 + u))
 * / u^2`, the logarithmic form of the integral rearranged so that it stays
 * accurate as the slope `c` vanishes (then `g = 1/2` and the turns are `(v1^2 -
 * v0^2) / (2 a L0)`). A phase of constant speed turns `v Δt / L(v)`. Turns are
 * accumulated at each phase and stride-row crossing during preparation. A
 * read adds only the partial piece at its current speed.
 */
export namespace motionCycleDistance {
  /* A distance cycle made ready to read. */
  export interface IPrepared {
    /* The profile read. */
    profile: IAutoMovieSpeedProfile.IProfile;

    /* The profile's phases, each with its turns, in the profile's order. */
    phases: readonly IPhase[];

    /* Turns completed at the end of the last phase; 0 without a phase. */
    total: number;

    /* Stride length in metres at a speed in metres per second. */
    length: (speed: number) => number;
  }

  /* One phase of the profile with the turns it carries. */
  export interface IPhase {
    /* The phase's first second. */
    start: number;

    /* Turns over the first seconds of the phase, by `t` from its start. */
    turns: (t: number) => number;

    /* Turns completed at its start. */
    before: number;

    /* Turns completed at its end. */
    after: number;

    /* Latest phase end reached at or before it, for first-arrival lookup. */
    end: number;
  }

  /*
   * Accumulate each phase's turns.
   */
  export function prepare(
    profile: IAutoMovieSpeedProfile.IProfile,
    strides: readonly IAutoMovieMotionCycle.IStride[],
  ): IPrepared {
    if (strides.length === 0)
      throw new Error("AutoMovieEngineMotionCycle: the stride table is empty");
    strides.forEach((row: IAutoMovieMotionCycle.IStride, k: number): void => {
      if (row.length <= 0 || row.speed < 0)
        throw new Error(
          `AutoMovieEngineMotionCycle: stride row ${k} needs a positive length and a speed of at least 0`,
        );
      if (k > 0 && row.speed <= strides[k - 1]!.speed)
        throw new Error(
          `AutoMovieEngineMotionCycle: stride row ${k}'s speed does not increase`,
        );
    });
    const piece: (speed: number) => IAffine = preparePiece(strides);
    function length(speed: number): number {
      const { base, slope }: IAffine = piece(speed);
      return base + slope * speed;
    }
    const phases: IPhase[] = [];
    let total: number = 0;
    let latest: number = -Infinity;
    for (const phase of profile.phases) {
      // A nominally empty cruise can end just before the preceding phase
      // by rounding. The earlier phase still owns that exact boundary.
      if (phase.end > latest) latest = phase.end;
      const turns: (t: number) => number = prepareSpan(
        strides,
        phase,
        piece,
        length,
      );
      const before: number = total;
      total = before + turns(phase.end - phase.start);
      phases.push({
        start: phase.start,
        turns,
        before,
        after: total,
        end: latest,
      });
    }
    return { profile, phases, total, length };
  }

  /*
   * Read turns since the profile opened, by local seconds on its clock.
   */
  export function prepareTurns({
    profile,
    phases: laid,
    total,
  }: IPrepared): (t: number) => number {
    const { start, end }: IAutoMovieSpeedProfile.IProfile = profile;
    if (laid.length === 0) return (): number => 0;
    const locate: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        laid.length - 1,
        (index: number): number => laid[index]!.end,
      );
    return (t: number): number => {
      if (t <= start) return 0;
      if (t >= end) return total;
      const index: number = locate(t);
      const found: IPhase = laid[index]!;
      return found.before + found.turns(t - found.start);
    };
  }

  /* `L = base + slope v` on one piece of the table. */
  interface IAffine {
    base: number;
    slope: number;
  }

  /*
   * The affine piece of the table at a speed: constant below the first row and
   * above the last, linear between rows. A speed exactly on a row takes the
   * piece above it, which agrees with the one below there.
   */
  function preparePiece(
    strides: readonly IAutoMovieMotionCycle.IStride[],
  ): (speed: number) => IAffine {
    const last: number = strides.length - 1;
    const first: IAutoMovieMotionCycle.IStride = strides[0]!;
    const final: IAutoMovieMotionCycle.IStride = strides[last]!;
    const below: IAffine = { base: first.length, slope: 0 };
    if (last === 0) return (): IAffine => below;
    const above: IAffine = { base: final.length, slope: 0 };
    const minimum: number = first.speed;
    const maximum: number = final.speed;
    const speeds: readonly number[] = strides.map(
      ({ speed }: IAutoMovieMotionCycle.IStride): number => speed,
    );
    const pieces: readonly IAffine[] = strides
      .slice(0, -1)
      .map((p: IAutoMovieMotionCycle.IStride, k: number): IAffine => {
        const q: IAutoMovieMotionCycle.IStride = strides[k + 1]!;
        const slope: number = (q.length - p.length) / (q.speed - p.speed);
        return { base: p.length - slope * p.speed, slope };
      });
    const locate: (speed: number) => number =
      AutoMovieEngineKeyframeSearch.prepareSegment(
        speeds.length,
        (index: number): number => speeds[index]!,
        "next",
      );
    return (speed: number): IAffine =>
      speed <= minimum
        ? below
        : speed >= maximum
          ? above
          : pieces[locate(speed)]!;
  }

  interface IMark {
    orderedSpeed: number;
    at: (speed: number) => number;
  }

  /*
   * Bake each speed interval's integral and accumulated turns.
   *
   * Like Godot's Curve3D::_bake, sample from ordered breakpoints with one search.
   */
  function prepareSpan(
    strides: readonly IAutoMovieMotionCycle.IStride[],
    phase: IAutoMovieSpeedProfile.IPhase,
    piece: (speed: number) => IAffine,
    length: (speed: number) => number,
  ): (t: number) => number {
    const acceleration: number = phase.acceleration;
    const duration: number = phase.end - phase.start;
    if (duration <= 0) return (): number => 0;
    // A braking phase is anchored at its end, where `speed` is read.
    const start: number =
      phase.anchor === "end"
        ? phase.speed - acceleration * duration
        : phase.speed;
    if (acceleration === 0) {
      if (start === 0) return (): number => 0;
      const rate: number = start / length(start);
      return (t: number): number => (t <= 0 ? 0 : rate * t);
    }

    const end: number = Math.max(0, start + acceleration * duration);
    const direction: number = acceleration > 0 ? 1 : -1;
    const minimum: number = Math.min(start, end);
    const maximum: number = Math.max(start, end);
    const cuts: number[] = [start];
    for (let i: number = 0; i < strides.length; i++) {
      const row: number = direction > 0 ? i : strides.length - 1 - i;
      const speed: number = strides[row]!.speed;
      if (speed > minimum && speed < maximum) cuts.push(speed);
    }
    cuts.push(end);
    const marks: IMark[] = [];
    let turns: number = 0;
    for (let i: number = 0; i < cuts.length - 1; ++i) {
      const from: number = cuts[i]!;
      const to: number = cuts[i + 1]!;
      const before: number = turns;
      const integrate: (speed: number) => number = prepareAffineTurns(
        piece(from + (to - from) / 2),
        from,
        acceleration,
      );
      marks.push({
        orderedSpeed: direction * from,
        at: (speed: number): number => before + integrate(speed),
      });
      turns = before + integrate(to);
    }
    const locate: (speed: number) => number =
      AutoMovieEngineKeyframeSearch.prepareSegment(
        marks.length + 1,
        (index: number): number => marks[index]!.orderedSpeed,
        "next",
      );
    const total: number = turns;
    return (t: number): number => {
      if (t <= 0) return 0;
      if (t >= duration) return total;
      const speed: number = Math.max(0, start + acceleration * t);
      return marks[locate(direction * speed)]!.at(speed);
    };
  }

  /*
   * `∫ v dv / (a (L0 + c v))` from `from` to `to`, in the cancellation-free
   * form the namespace comment derives.
   */
  function prepareAffineTurns(
    { base, slope }: IAffine,
    from: number,
    acceleration: number,
  ): (to: number) => number {
    const length: number = base + slope * from;
    if (slope === 0)
      return (to: number): number =>
        (((from + to) / 2) * (to - from)) / length / acceleration;
    const squared: number = length * length;
    return (to: number): number => {
      const delta: number = to - from;
      const u: number = (slope * delta) / length;
      return (
        ((from * delta) / length +
          (base * delta * delta * logRemainder(u)) / squared) /
        acceleration
      );
    };
  }

  /*
   * `g(u) = (u - log(1 + u)) / u^2` for `u > -1`: by its Maclaurin series
   * `Σ (-1)^n u^(n-2) / n` from `n = 2` when `|u| < 1/64`, where twelve terms
   * leave a remainder below `64^-12`, and directly otherwise, where the
   * subtraction loses under two decimal digits.
   */
  function logRemainder(u: number): number {
    if (Math.abs(u) >= 1 / 64) return (u - Math.log1p(u)) / (u * u);
    let sum: number = 0;
    for (const coefficient of LOG_REMAINDER_COEFFICIENTS)
      sum = sum * u + coefficient;
    return sum;
  }
}

/** Log remainder coefficients in descending powers for Horner's rule. */
const LOG_REMAINDER_COEFFICIENTS: readonly number[] = [
  -1 / 13,
  1 / 12,
  -1 / 11,
  1 / 10,
  -1 / 9,
  1 / 8,
  -1 / 7,
  1 / 6,
  -1 / 5,
  1 / 4,
  -1 / 3,
  1 / 2,
];
