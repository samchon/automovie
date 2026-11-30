import type {
  IAutoMovieMotionCycle,
  IAutoMovieSpeedProfile,
} from "@automovie/interface";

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

    /* The stride table and its prepared integration spans. */
    strides: readonly IAutoMovieMotionCycle.IStride[];
    spans: readonly ISpan[];

    /* Turns completed at each phase's start, one more entry for the end. */
    before: readonly number[];

    /* Latest phase end reached at each index, for first-arrival lookup. */
    ends: readonly number[];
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
    const before: number[] = [0];
    const spans: ISpan[] = [];
    const ends: number[] = [];
    let latest: number = -Infinity;
    for (const phase of profile.phases) {
      // A nominally empty cruise can end just before the preceding phase
      // by rounding. The earlier phase still owns that exact boundary.
      if (phase.end > latest) latest = phase.end;
      ends.push(latest);
      const baked: ISpan = bake(strides, phase);
      spans.push(baked);
      before.push(
        before[before.length - 1]! +
          span(strides, baked, phase.end - phase.start),
      );
    }
    return { profile, strides, spans, before, ends };
  }

  /*
   * Turns from the profile's start to a film second, without the offset.
   */
  export function turns(prepared: IPrepared, seconds: number): number {
    const phases: readonly IAutoMovieSpeedProfile.IPhase[] =
      prepared.profile.phases;
    if (phases.length === 0 || seconds <= prepared.profile.start) return 0;
    if (seconds >= prepared.profile.end) return prepared.before[phases.length]!;
    const index: number = locate(prepared.ends, seconds);
    const phase: IAutoMovieSpeedProfile.IPhase = phases[index]!;
    return (
      prepared.before[index]! +
      span(prepared.strides, prepared.spans[index]!, seconds - phase.start)
    );
  }

  /*
   * The stride length at a speed.
   */
  export function length(
    strides: readonly IAutoMovieMotionCycle.IStride[],
    speed: number,
  ): number {
    const affine: IAffine = piece(strides, speed);
    return affine.base + affine.slope * speed;
  }

  /*
   * The index of the phase holding a second inside the profile: the first
   * whose end is at or after it, as the profile's own `at` chooses.
   */
  function locate(ends: readonly number[], seconds: number): number {
    let low: number = 0;
    let high: number = ends.length - 1;
    while (low < high) {
      const middle: number = low + ((high - low) >>> 1);
      if (ends[middle]! >= seconds) high = middle;
      else low = middle + 1;
    }
    return low;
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
  function piece(
    strides: readonly IAutoMovieMotionCycle.IStride[],
    speed: number,
  ): IAffine {
    const last: number = strides.length - 1;
    if (speed <= strides[0]!.speed)
      return { base: strides[0]!.length, slope: 0 };
    if (speed >= strides[last]!.speed)
      return { base: strides[last]!.length, slope: 0 };
    let low: number = 0;
    let high: number = last;
    while (high - low > 1) {
      const middle: number = (low + high) >>> 1;
      if (strides[middle]!.speed <= speed) low = middle;
      else high = middle;
    }
    const p: IAutoMovieMotionCycle.IStride = strides[low]!;
    const q: IAutoMovieMotionCycle.IStride = strides[low + 1]!;
    const slope: number = (q.length - p.length) / (q.speed - p.speed);
    return { base: p.length - slope * p.speed, slope };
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
        constantLength: start === 0 ? 0 : length(strides, start),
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
          from.turns + turnsBetween(strides, from.speed, speed, acceleration),
      });
    }
    return { acceleration, constantLength: 0, marks };
  }

  /*
   * Turns over the first `elapsed` seconds of a phase.
   */
  function span(
    strides: readonly IAutoMovieMotionCycle.IStride[],
    baked: ISpan,
    elapsed: number,
  ): number {
    if (elapsed <= 0) return 0;
    const { acceleration, constantLength, marks }: ISpan = baked;
    const start: number = marks[0]!.speed;
    if (acceleration === 0)
      return start === 0 ? 0 : (start * elapsed) / constantLength;
    const speed: number = Math.max(0, start + acceleration * elapsed);
    const rising: boolean = speed > start;
    let low: number = 0;
    let high: number = marks.length;
    while (high - low > 1) {
      const middle: number = (low + high) >>> 1;
      const cutoff: number = marks[middle]!.speed;
      // A sample on a crossing uses the preceding piece.
      if (rising ? cutoff < speed : cutoff > speed) low = middle;
      else high = middle;
    }
    const from: IMark = marks[low]!;
    return from.turns + turnsBetween(strides, from.speed, speed, acceleration);
  }

  /* The midpoint selects the affine piece between adjacent cuts. */
  function turnsBetween(
    strides: readonly IAutoMovieMotionCycle.IStride[],
    from: number,
    to: number,
    acceleration: number,
  ): number {
    return affineTurns(piece(strides, (from + to) / 2), from, to, acceleration);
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
