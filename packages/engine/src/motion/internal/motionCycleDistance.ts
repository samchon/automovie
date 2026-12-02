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
  }

  /* One phase of the profile with the turns it carries. */
  export interface IPhase {
    /* The phase's first second. */
    start: number;

    /* Turns over the first seconds of the phase, by `t` from its start. */
    span: (t: number) => number;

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
    const turnsBetween: ITurnsBetween = prepareTurnsBetween(strides);
    const length: (speed: number) => number = prepareLength(strides);
    const phases: IPhase[] = [];
    let total: number = 0;
    let latest: number = -Infinity;
    for (const phase of profile.phases) {
      // A nominally empty cruise can end just before the preceding phase
      // by rounding. The earlier phase still owns that exact boundary.
      if (phase.end > latest) latest = phase.end;
      const span: (t: number) => number = prepareSpan(
        bake(strides, phase, turnsBetween, length),
        turnsBetween,
      );
      const before: number = total;
      total = before + span(phase.end - phase.start);
      phases.push({ start: phase.start, span, before, after: total, end: latest });
    }
    return { profile, phases, total };
  }

  /*
   * A reader of the turns from the profile's start to `t` on the film's clock,
   * without the offset. A phase is the first whose end is after `t`, as the
   * profile's own `at` chooses.
   */
  export function prepareTurns({
    profile,
    phases: laid,
    total,
  }: IPrepared): (t: number) => number {
    const { phases, start, end }: IAutoMovieSpeedProfile.IProfile = profile;
    if (phases.length === 0) return (): number => 0;
    const last: number = phases.length - 1;
    const locate: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        last,
        (index: number): number => laid[index]!.end,
      );
    return (t: number): number => {
      if (t <= start) return 0;
      if (t >= end) return total;
      const index: number = locate(t);
      const found: IPhase = laid[index]!;
      return found.before + found.span(t - found.start);
    };
  }

  /*
   * A reader of the stride length at a speed.
   */
  export function prepareLength(
    strides: readonly IAutoMovieMotionCycle.IStride[],
  ): (speed: number) => number {
    const piece: (speed: number) => IAffine = preparePiece(strides);
    return (speed: number): number => {
      const affine: IAffine = piece(speed);
      return affine.base + affine.slope * speed;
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
    const pieces: readonly IAffine[] = strides
      .slice(0, -1)
      .map((p: IAutoMovieMotionCycle.IStride, k: number): IAffine => {
        const q: IAutoMovieMotionCycle.IStride = strides[k + 1]!;
        const slope: number = (q.length - p.length) / (q.speed - p.speed);
        return { base: p.length - slope * p.speed, slope };
      });
    const locate: (speed: number) => number =
      AutoMovieEngineKeyframeSearch.prepareSegment(
        strides.length,
        (index: number): number => strides[index]!.speed,
        "next",
      );
    return (speed: number): IAffine =>
      speed <= first.speed
        ? { base: first.length, slope: 0 }
        : speed >= final.speed
          ? { base: final.length, slope: 0 }
          : pieces[locate(speed)]!;
  }

  interface ISpan {
    acceleration: number;
    constantLength: number;
    marks: readonly IMark[];
  }

  interface IMark {
    speed: number;
    turns: number;
  }

  /*
   * Like Godot's Curve3D::_bake, keep the ordered breakpoints and their
   * cumulative measure so sampling can bisect them without rebuilding them.
   */
  function bake(
    strides: readonly IAutoMovieMotionCycle.IStride[],
    phase: IAutoMovieSpeedProfile.IPhase,
    turnsBetween: ITurnsBetween,
    length: (speed: number) => number,
  ): ISpan {
    const acceleration: number = phase.acceleration;
    const duration: number = phase.end - phase.start;
    // A braking phase is anchored at its end, where `speed` is read.
    const start: number =
      phase.anchor === "end"
        ? phase.speed - acceleration * duration
        : phase.speed;
    const marks: IMark[] = [{ speed: start, turns: 0 }];
    if (acceleration === 0)
      return {
        acceleration,
        constantLength: start === 0 ? 0 : length(start),
        marks,
      };

    const end: number = Math.max(0, start + acceleration * duration);
    const rising: boolean = end > start;
    const minimum: number = Math.min(start, end);
    const maximum: number = Math.max(start, end);
    for (let i: number = 0; i < strides.length; i++) {
      const speed: number = strides[rising ? i : strides.length - 1 - i]!.speed;
      if (!(speed > minimum && speed < maximum)) continue;
      const from: IMark = marks[marks.length - 1]!;
      marks.push({
        speed,
        turns:
          from.turns + turnsBetween(from.speed, speed, acceleration),
      });
    }
    return { acceleration, constantLength: 0, marks };
  }

  /*
   * A reader of the turns over the first `t` seconds of a phase.
   */
  function prepareSpan(
    { acceleration, constantLength, marks }: ISpan,
    turnsBetween: ITurnsBetween,
  ): (t: number) => number {
    const start: number = marks[0]!.speed;
    if (acceleration === 0)
      return start === 0
        ? (): number => 0
        : (t: number): number => (t <= 0 ? 0 : (start * t) / constantLength);
    const rising: (speed: number) => number =
      AutoMovieEngineKeyframeSearch.prepareSegment(
        marks.length + 1,
        (index: number): number => marks[index]!.speed,
        "next",
      );
    const falling: (speed: number) => number =
      AutoMovieEngineKeyframeSearch.prepareSegment(
        marks.length + 1,
        (index: number): number => -marks[index]!.speed,
        "next",
      );
    return (t: number): number => {
      if (t <= 0) return 0;
      const speed: number = Math.max(0, start + acceleration * t);
      const from: IMark =
        marks[speed > start ? rising(speed) : falling(-speed)]!;
      return from.turns + turnsBetween(from.speed, speed, acceleration);
    };
  }

  /*
   * Turns from one speed to another at an acceleration.
   */
  interface ITurnsBetween {
    (from: number, to: number, acceleration: number): number;
  }

  /* The midpoint selects the affine piece between adjacent cuts. */
  function prepareTurnsBetween(
    strides: readonly IAutoMovieMotionCycle.IStride[],
  ): ITurnsBetween {
    const piece: (speed: number) => IAffine = preparePiece(strides);
    return (from: number, to: number, acceleration: number): number =>
      affineTurns(piece((from + to) / 2), from, to, acceleration);
  }

  /*
   * `∫ v dv / (a (L0 + c v))` from `from` to `to`, in the cancellation-free
   * form the namespace comment derives.
   */
  function affineTurns(
    affine: IAffine,
    from: number,
    to: number,
    a: number,
  ): number {
    const w: number = affine.base + affine.slope * from;
    const delta: number = to - from;
    const u: number = (affine.slope * delta) / w;
    return (
      ((from * delta) / w +
        (affine.base * delta * delta * logRemainder(u)) / (w * w)) /
      a
    );
  }

  /*
   * `g(u) = (u - log(1 + u)) / u^2` for `u > -1`: by its Maclaurin series
   * `Σ (-1)^n u^(n-2) / n` from `n = 2` when `|u| < 1/64`, where twelve terms
   * leave a remainder below `64^-12`, and directly otherwise, where the
   * subtraction loses under two decimal digits.
   */
  function logRemainder(u: number): number {
    if (Math.abs(u) >= 1 / 64) return (u - Math.log1p(u)) / (u * u);
    // Horner's rule from the highest power.
    let sum: number = 0;
    for (let n: number = 13; n >= 2; n--)
      sum = sum * u + (n % 2 === 0 ? 1 : -1) / n;
    return sum;
  }
}
