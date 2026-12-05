import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionSkinCut,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineLoftAdmissionError } from "./AutoMovieEngineLoftAdmissionError";
import { AutoMovieEngineSolidVector } from "./AutoMovieEngineSolidVector";

/**
 * A face's skin cut by a surface fixed in space: the curve `u = rho(v)` on the
 * face's chart along which the skin enters the region a set of planes keeps,
 * read with the two derivatives a band's edge needs
 * (`IAutoMovieConstructionSplit.ICut`).
 *
 * The region is `G(x) >= 0`, `G` the minimum of the planes' signed distances
 * `g_i(x) = n_i . (x - q_i)`, or with a rounding length `r` their smooth
 * minimum `-r ln(sum_i exp(-g_i / r))`, which lies below the minimum by at most
 * `r ln(planes)` and has the gradient `sum_i w_i n_i`, `w_i = exp(-g_i / r) /
 * sum`, and the Hessian `-(sum_i w_i n_i n_i^T - grad grad^T) / r`. On the skin
 * `S(u, v)` the residual is `F(u, v) = G(S(u, v))`; the rail's station at a
 * phase is the first root of `F` in `u` from the end that faces the band, and
 * by the implicit function theorem `rho' = -F_v / F_u` and `rho'' = -(F_vv + 2
 * F_uv rho' + F_uu rho'^2) / F_u`, every term the chain rule on the skin's own
 * 2-jet, so no derivative is differenced.
 */
export namespace AutoMovieEngineConstructionSkinCut {
  /**
   * Build a cut, or the reason it cannot be built.
   *
   * At each of `samples` phases the residual is read along the face's own
   * stations from the end that faces the band; the first station at which it
   * turns positive brackets the root, found by bisection to the last bit. A
   * reading at any phase starts Newton's iteration from the two nearest
   * admitted roots joined linearly and falls back to that bracketing when the
   * iteration leaves the domain or does not settle, so a reading depends on its
   * phase alone.
   *
   * @param input The skin, the planes and the sampling.
   * @returns The cut, or the refusal naming the phase.
   */
  export function create(
    input: IAutoMovieConstructionSkinCut.IInput,
  ): IAutoMovieResult<IAutoMovieConstructionSkinCut.ICut> {
    const { surface, planes, into }: IAutoMovieConstructionSkinCut.IInput =
      input;
    const turn: number = 2 * Math.PI;
    const m: number = input.samples;
    if (planes.length === 0)
      return { success: false, reason: "the cut has no plane" };
    if (m < 8)
      return {
        success: false,
        reason: `the cut's ${m} samples are fewer than 8`,
      };
    const ordered: number[] =
      into === 1 ? [...input.stations] : [...input.stations].reverse();
    if (ordered.length < 2)
      return { success: false, reason: "the face has fewer than two stations" };
    const [low, high]: [number, number] = [
      Math.min(ordered[0]!, ordered[ordered.length - 1]!),
      Math.max(ordered[0]!, ordered[ordered.length - 1]!),
    ];
    const round: number | undefined = input.round;

    /**
     * Read the cut field's residual at a point.
     *
     * `weights` is filled only for Newton's slope or the final station's
     * derivatives.
     */
    function field(p: readonly number[], weights?: number[]): number {
      const g: number[] = planes.map(
        (plane: IAutoMovieConstructionSkinCut.IPlane): number =>
          plane.normal[0] * (p[0]! - plane.point[0]) +
          plane.normal[1] * (p[1]! - plane.point[1]) +
          plane.normal[2] * (p[2]! - plane.point[2]),
      );
      const least: number = Math.min(...g);
      if (round === undefined) {
        if (weights !== undefined) {
          const first: number = g.indexOf(least);
          for (let i: number = 0; i < g.length; ++i)
            weights[i] = i === first ? 1 : 0;
        }
        return least;
      }
      const e: number[] = g.map((x: number): number =>
        Math.exp(-(x - least) / round),
      );
      const sum: number = e.reduce((a: number, b: number): number => a + b, 0);
      if (weights !== undefined)
        for (let i: number = 0; i < e.length; ++i) weights[i] = e[i]! / sum;
      return least - round * Math.log(sum);
    }
    /** Read the residual on the skin at a station and phase. */
    function residual(u: number, psi: number): number {
      return field(surface.jet(u, psi).p);
    }

    /**
     * Sample the residual and its station slope at a station and phase.
     *
     * The chart's jet is kept for the implicit derivatives at the root.
     */
    function sample(u: number, psi: number): ISample {
      const jet: IAutoMovieSolidSurface.IJet = surface.jet(u, psi);
      const weights: number[] = [];
      const F: number = field(jet.p, weights);
      const gradient: AutoMovieVector3Tuple = [0, 0, 0];
      planes.forEach(
        (plane: IAutoMovieConstructionSkinCut.IPlane, i: number): void => {
          gradient[0] += weights[i]! * plane.normal[0];
          gradient[1] += weights[i]! * plane.normal[1];
          gradient[2] += weights[i]! * plane.normal[2];
        },
      );
      return {
        u,
        jet,
        weights,
        gradient,
        F,
        Fu: AutoMovieEngineSolidVector.dot(gradient, jet.u),
      };
    }

    /** Read the region's Hessian along two tangent directions. */
    function quadratic(
      a: AutoMovieVector3Tuple,
      b: AutoMovieVector3Tuple,
      gradient: AutoMovieVector3Tuple,
      weights: readonly number[],
    ): number {
      if (round === undefined) return 0;
      let sum: number = 0;
      planes.forEach(
        (plane: IAutoMovieConstructionSkinCut.IPlane, i: number): void => {
          sum += weights[i]! * AutoMovieEngineSolidVector.dot(plane.normal, a) * AutoMovieEngineSolidVector.dot(plane.normal, b);
        },
      );
      return -(sum - AutoMovieEngineSolidVector.dot(gradient, a) * AutoMovieEngineSolidVector.dot(gradient, b)) / round;
    }

    /** Find the first root from the facing end by bracket and bisection. */
    function bracketed(psi: number): IAutoMovieResult<number> {
      let before: number = ordered[0]!;
      if (residual(before, psi) >= 0)
        return {
          success: false,
          reason: `at phase ${psi} rad the skin is already inside the cut at the end that faces the band`,
        };
      for (let i: number = 1; i < ordered.length; ++i) {
        const here: number = ordered[i]!;
        if (residual(here, psi) > 0) {
          let [lo, hi]: [number, number] = [before, here];
          for (let step: number = 0; step < 200; ++step) {
            const mid: number = (lo + hi) / 2;
            if (mid === lo || mid === hi) break;
            if (residual(mid, psi) > 0) hi = mid;
            else lo = mid;
          }
          return { success: true, value: hi };
        }
        before = here;
      }
      return {
        success: false,
        reason: `at phase ${psi} rad the skin never enters the cut inside its domain [${low}, ${high}] mm`,
      };
    }

    // The admitted roots at the sample phases.
    const table: number[] = [];
    for (let k: number = 0; k < m; ++k) {
      const psi: number = (turn * k) / m;
      const root: IAutoMovieResult<number> = bracketed(psi);
      if (!root.success) return root;
      if (into * sample(root.value, psi).Fu <= 0)
        return {
          success: false,
          reason: `at phase ${psi} rad the skin is tangent to the cut`,
        };
      table.push(root.value);
    }

    /** Solve the root at a phase: Newton from admitted roots, else bracket. */
    function solve(psi: number): ISample {
      const x: number = (((psi % turn) + turn) % turn) * (m / turn);
      const k: number = Math.min(m - 1, Math.floor(x));
      const f: number = x - k;
      let u: number = table[k]! * (1 - f) + table[(k + 1) % m]! * f;
      for (let step: number = 0; step < 24; ++step) {
        const read: ISample = sample(u, psi);
        const { F, Fu }: ISample = read;
        if (into * Fu <= 0) break;
        const next: number = u - F / Fu;
        if (next < low || next > high) break;
        if (Math.abs(next - u) <= 4 * Number.EPSILON * Math.max(1, Math.abs(u)))
          return Object.is(next, u) ? read : sample(next, psi);
        u = next;
      }
      const root: IAutoMovieResult<number> = bracketed(psi);
      if (!root.success)
        throw new AutoMovieEngineLoftAdmissionError(
          `${surface.name}'s cut: ${root.reason}`,
        );
      return sample(root.value, psi);
    }
    const value: IAutoMovieConstructionSkinCut.ICut = {
      reach: [Math.min(...table), Math.max(...table)],
      at: (psi: number): [number, number, number] => {
        const { u, jet, gradient, weights, Fu }: ISample = solve(psi);
        if (into * Fu <= 0)
          throw new AutoMovieEngineLoftAdmissionError(
            `${surface.name}'s cut: at phase ${psi} rad the skin is tangent to the cut`,
          );
        const first: number = -AutoMovieEngineSolidVector.dot(gradient, jet.v) / Fu;
        const Fuu: number =
          quadratic(jet.u, jet.u, gradient, weights) + AutoMovieEngineSolidVector.dot(gradient, jet.uu);
        const Fuv: number =
          quadratic(jet.u, jet.v, gradient, weights) + AutoMovieEngineSolidVector.dot(gradient, jet.uv);
        const Fvv: number =
          quadratic(jet.v, jet.v, gradient, weights) + AutoMovieEngineSolidVector.dot(gradient, jet.vv);
        return [u, first, -(Fvv + 2 * Fuv * first + Fuu * first * first) / Fu];
      },
    };
    return { success: true, value };
  }

  /** A residual reading with the gradient and jet kept for derivatives. */
  interface ISample {
    u: number;
    jet: IAutoMovieSolidSurface.IJet;
    weights: number[];
    gradient: AutoMovieVector3Tuple;
    F: number;
    Fu: number;
  }
}
