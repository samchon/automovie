import type {
  IAutoMovieLoftChain,
  IAutoMovieLoftCoefficientSource,
  IAutoMovieLoftPhaseReading,
  IAutoMovieLoftSectionFrame,
  IAutoMovieLoftSectionPhase,
  IAutoMovieSolidSurface,
  IAutoMovieStationHermite,
} from "@automovie/interface";

import { AutoMovieEngineLoftCapRead } from "./AutoMovieEngineLoftCapRead";
import { AutoMovieEngineLoftChain } from "./AutoMovieEngineLoftChain";
import { AutoMovieEngineLoftCoefficientSource } from "./AutoMovieEngineLoftCoefficientSource";
import { AutoMovieEngineLoftFrame } from "./AutoMovieEngineLoftFrame";
import { AutoMovieEngineLoftReliefCompose } from "./AutoMovieEngineLoftReliefCompose";
import { AutoMovieEngineLoftSection } from "./AutoMovieEngineLoftSection";
import { AutoMovieEngineSplineCurve } from "./AutoMovieEngineSplineCurve";
import { AutoMovieEngineStationHermite } from "./AutoMovieEngineStationHermite";

/** Value-only loft station samplers and the lazy single point reader. */
export namespace AutoMovieEngineLoftPoint {
  /**
   * World point of the chain at station s as a function of phase.
   *
   * The section, plane and lift of a station cost as much as the whole chain's
   * order, so a caller reading a station at many separate phases takes them
   * from here rather than through {@link AutoMovieEngineLoftChain.ring} one phase at a
   * time.
   *
   * @param chain Chain to evaluate.
   * @param s Station within the chain; world height for horizontal layers.
   */
  export function sampler(
    chain: IAutoMovieLoftChain,
    s: number,
  ): (t: number) => [number, number, number] {
    if (chain.solid !== undefined) {
      AutoMovieEngineLoftChain.bracket(chain, s);
      const surface: IAutoMovieSolidSurface = chain.solid.surface;
      return (t: number): [number, number, number] =>
        surface.point?.(s, t) ?? surface.jet(s, t).p;
    }
    return chain.basis === "spline" && !AutoMovieEngineLoftSection.present(chain)
      ? lazy(chain, s)
      : whole(chain, s);
  }

  /**
   * One world point of the chain at station s and phase t, read directly: a
   * reader of many phases at one station takes {@link sampler} instead.
   *
   * @param chain Chain to evaluate.
   * @param s Station within the chain.
   * @param t Phase in radians.
   */
  export function point(
    chain: IAutoMovieLoftChain,
    s: number,
    t: number,
  ): [number, number, number] {
    return sampler(chain, s)(t);
  }

  /** Actual world value and phase tangent without physical station2 admission. */
  export function phaseSampler(
    chain: IAutoMovieLoftChain,
    s: number,
  ): IAutoMovieLoftChain.IPhaseSamplerResult {
    if (chain.solid !== undefined) {
      AutoMovieEngineLoftChain.bracket(chain, s);
      const surface: IAutoMovieSolidSurface = chain.solid.surface;
      return (t: number): IAutoMovieLoftPhaseReading => {
        const j: IAutoMovieSolidSurface.IJet = surface.jet(s, t);
        return { p: j.p, t: j.v };
      };
    }
    const cap: ((phi: number) => IAutoMovieLoftPhaseReading) | null =
      AutoMovieEngineLoftCapRead.phase(chain, s);
    if (cap !== null) return cap;
    const source: ((phi: number) => IAutoMovieLoftSectionPhase) | null =
      AutoMovieEngineLoftSection.phase(chain, s);
    const c: number[] | null =
      source === null ? AutoMovieEngineLoftChain.coefficients(chain, s) : null;
    const f: IAutoMovieLoftSectionFrame = AutoMovieEngineLoftChain.frame(chain, s);
    const n: [number, number, number] = normal(f);
    const l: number[] | null = AutoMovieEngineLoftChain.lift(chain, s);
    const lifted: number[] | null = l === null ? null : [...l, ...l];
    return (
      t: number,
    ): { p: [number, number, number]; t: [number, number, number] } => {
      const local: { p: readonly number[]; t: readonly number[] } =
        source === null ? legacyPhase(chain, c!, t) : source(t);
      const p: [number, number, number] = AutoMovieEngineLoftFrame.place(
        f,
        local.p[0]!,
        local.p[1]!,
      );
      const dt: [number, number, number] = [0, 0, 0];
      for (let k: number = 0; k < 3; k++)
        dt[k] = f.u[k]! * local.t[0]! + f.v[k]! * local.t[1]!;
      if (lifted !== null) {
        const h: [number, number, number, number] =
          AutoMovieEngineSplineCurve.evaluate(lifted, chain.order, t);
        for (let k: number = 0; k < 3; k++) {
          p[k]! += h[0] * n[k]!;
          dt[k]! += h[2] * n[k]!;
        }
      }
      AutoMovieEngineLoftReliefCompose.phase({ p, t: dt }, chain.reliefs ?? [], s, t);
      return { p, t: dt };
    };
  }

  /*
   * The sampler whose section and lift rows are combined whole, at once.
   */
  function whole(
    chain: IAutoMovieLoftChain,
    s: number,
  ): (t: number) => [number, number, number] {
    const cap: ((phi: number) => IAutoMovieLoftPhaseReading) | null =
      AutoMovieEngineLoftCapRead.phase(chain, s);
    if (cap !== null) return (t: number): [number, number, number] => cap(t).p;
    const source: ((phi: number) => IAutoMovieLoftSectionPhase) | null =
      AutoMovieEngineLoftSection.phase(chain, s);
    const c: number[] | null =
      source === null ? AutoMovieEngineLoftChain.coefficients(chain, s) : null;
    const f: IAutoMovieLoftSectionFrame = AutoMovieEngineLoftChain.frame(chain, s);

    // A lifted section leaves its plane along the frame normal by the
    // spline of its lift values, evaluated as the x block of a section
    // whose z block repeats it.
    const l: number[] | null = AutoMovieEngineLoftChain.lift(chain, s);
    const lifted: number[] | null = l === null ? null : [...l, ...l];
    const n: [number, number, number] = normal(f);

    return (t: number): [number, number, number] => {
      const p: readonly number[] =
        source === null
          ? AutoMovieEngineLoftChain.section(chain, c!, t)
          : source(t).p;
      const q: [number, number, number] = AutoMovieEngineLoftFrame.place(
        f,
        p[0]!,
        p[1]!,
      );
      if (lifted !== null) {
        const h: number = AutoMovieEngineSplineCurve.evaluate(
          lifted,
          chain.order,
          t,
        )[0];
        for (let k: number = 0; k < 3; k++) q[k]! += h * n[k]!;
      }
      AutoMovieEngineLoftReliefCompose.point(q, chain.reliefs ?? [], s, t);
      return q;
    };
  }

  /*
   * A spline chain's sampler whose section and lift controls are
   * combined only as its phases read them: a uniform cubic B-spline reads four
   * controls per coordinate at a phase, so a Newton step or a foot search that
   * meets a new station at a phase or two pays for those few controls instead
   * of the whole row. Each control is the same Hermite combination
   * AutoMovieEngineLoftChain.coefficients and AutoMovieEngineLoftChain.lift
   * write for the whole row, entry by entry, so every point is the sampler's to
   * the bit.
   */
  function lazy(
    chain: IAutoMovieLoftChain,
    s: number,
  ): (t: number) => [number, number, number] {
    const layers: readonly IAutoMovieLoftChain.ILayer[] = chain.layers;
    const [lo, hi]: [number, number] = AutoMovieEngineLoftChain.bracket(chain, s);
    const a: IAutoMovieLoftChain.ILayer = layers[lo]!;
    const b: IAutoMovieLoftChain.ILayer = layers[hi]!;
    const H: number = b.y - a.y;
    const u: number = Math.min(1, Math.max(0, (s - a.y) / H));
    const f: IAutoMovieLoftSectionFrame = AutoMovieEngineLoftChain.frame(chain, s);
    const n: [number, number, number] = normal(f);
    const N: number = chain.order;

    // One entry of the row, as `hermite` combines it.
    const entry: Entry = (
      av: (k: number) => number,
      am: (k: number) => number,
      ac: readonly number[] | undefined,
      bv: (k: number) => number,
      bm: (k: number) => number,
      bc: readonly number[] | undefined,
    ): ((k: number) => number) => {
      if (ac !== undefined && bc !== undefined) {
        const w: number[] = AutoMovieEngineStationHermite.weights(u, H, 0, true);
        return (k: number): number =>
          w[0]! * av(k) +
          w[1]! * am(k) +
          w[2]! * ac[k]! +
          w[3]! * bc[k]! +
          w[4]! * bm(k) +
          w[5]! * bv(k);
      }
      const h00: number = 2 * u ** 3 - 3 * u ** 2 + 1;
      const h10: number = u ** 3 - 2 * u ** 2 + u;
      const h01: number = -2 * u ** 3 + 3 * u ** 2;
      const h11: number = u ** 3 - u ** 2;
      return (k: number): number =>
        h00 * av(k) + h10 * H * am(k) + h01 * bv(k) + h11 * H * bm(k);
    };
    const source: IAutoMovieLoftCoefficientSource.IControls | null =
      AutoMovieEngineLoftCoefficientSource.controls(chain, s);
    const weights: readonly number[] | undefined =
      source === null
        ? undefined
        : AutoMovieEngineLoftCoefficientSource.weights(source, 0);
    const section: Pick =
      source === null
        ? entry(
            (k: number): number => a.coefficients[k]!,
            (k: number): number => a.slopes[k]!,
            a.curvatures,
            (k: number): number => b.coefficients[k]!,
            (k: number): number => b.slopes[k]!,
            b.curvatures,
          )
        : (k: number): number => scalar(source.a, source.b, weights!, k);
    const lifting: ((k: number) => number) | null = !layers.some(
      (l: IAutoMovieLoftChain.ILayer): boolean => l.lift !== undefined,
    )
      ? null
      : entry(
          (k: number): number => (a.lift !== undefined ? a.lift[k]! : 0),
          (k: number): number => (a.lift !== undefined ? a.liftSlopes![k]! : 0),
          a.liftCurvatures,
          (k: number): number => (b.lift !== undefined ? b.lift[k]! : 0),
          (k: number): number => (b.lift !== undefined ? b.liftSlopes![k]! : 0),
          b.liftCurvatures,
        );

    // The row and the doubled lift, filled where a phase reads them.
    const c: number[] = new Array<number>(2 * N);
    const lifted: number[] | null =
      lifting === null ? null : new Array<number>(2 * N);
    const filled: Uint8Array = new Uint8Array(N);
    const fill: (j: number) => void = (j: number): void => {
      if (filled[j] === 1) return;
      c[j] = section(j);
      c[N + j] = section(N + j);
      if (lifted !== null) {
        const h: number = lifting!(j);
        lifted[j] = h;
        lifted[N + j] = h;
      }
      filled[j] = 1;
    };
    return (t: number): [number, number, number] => {
      // The four controls `AutoMovieEngineSplineCurve.evaluate` reads at t.
      const i: number = Math.min(
        N - 1,
        Math.floor(((((t / (2 * Math.PI)) % 1) + 1) % 1) * N),
      );
      for (let d: number = -1; d <= 2; d++) fill((i + d + N) % N);
      const p: [number, number, number, number] = AutoMovieEngineSplineCurve.evaluate(
        c,
        N,
        t,
      );
      const q: [number, number, number] = AutoMovieEngineLoftFrame.place(
        f,
        p[0],
        p[1],
      );
      if (lifted !== null) {
        const h: number = AutoMovieEngineSplineCurve.evaluate(lifted, N, t)[0];
        for (let k: number = 0; k < 3; k++) q[k]! += h * n[k]!;
      }
      AutoMovieEngineLoftReliefCompose.point(q, chain.reliefs ?? [], s, t);
      return q;
    };
  }

  /*
   * One coefficient in the unchanged left-associated Hermite combination order.
   */
  function scalar(
    a: IAutoMovieStationHermite.IEnd,
    b: IAutoMovieStationHermite.IEnd,
    w: readonly number[],
    k: number,
  ): number {
    return (
      w[0]! * a.value[k]! +
      w[1]! * a.slope[k]! +
      (a.curvature === undefined ? 0 : w[2]! * a.curvature[k]!) +
      (b.curvature === undefined ? 0 : w[3]! * b.curvature[k]!) +
      w[4]! * b.slope[k]! +
      w[5]! * b.value[k]!
    );
  }

  /*
   * Unit normal `v x u` of a section frame: up for a horizontal frame.
   */
  function normal(f: IAutoMovieLoftSectionFrame): [number, number, number] {
    return [
      f.v[1] * f.u[2] - f.v[2] * f.u[1],
      f.v[2] * f.u[0] - f.v[0] * f.u[2],
      f.v[0] * f.u[1] - f.v[1] * f.u[0],
    ];
  }
}

/*
 * Preserve the actual legacy basis value and first phase derivative.
 */
function legacyPhase(
  chain: IAutoMovieLoftChain,
  coefficients: number[],
  phase: number,
): { p: [number, number]; t: [number, number] } {
  const q: [number, number, number, number] = AutoMovieEngineLoftChain.section(
    chain,
    coefficients,
    phase,
  );
  return { p: [q[0], q[1]], t: [q[2], q[3]] };
}

/*
 * One lazily read control component.
 */
type Pick = (k: number) => number;

/*
 * Existing cubic/quintic endpoint-reader preparation.
 */
type Entry = (
  av: Pick,
  am: Pick,
  ac: readonly number[] | undefined,
  bv: Pick,
  bm: Pick,
  bc: readonly number[] | undefined,
) => Pick;
