import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionBandEdge,
  IAutoMovieConstructionPortField,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineConstructionPortField } from "./AutoMovieEngineConstructionPortField";
import { AutoMovieEngineSolidVector } from "./AutoMovieEngineSolidVector";
import { invertConstructionRailPhase } from "./construction/internal/invertConstructionRailPhase";

/**
 * A split band whose end edge is its child's rail curve at every clock, not
 * only at its columns (`IAutoMovieConstructionSplit.ICut`).
 *
 * The column strip `B(u, c)` ends on the rail at its columns and, between them,
 * on its own interpolation of the columns' ends. With `E(c) = P(rho(chi(c)),
 * chi(c))` the child's point on its rail at the band's correspondence `chi`
 * (the periodic cubic through the columns' child phases) and `V(s) = s^3 (10 -
 * 15 s + 6 s^2)`, `s = u / L`, the band is
 *
 * ```text
 * S(u, c) = B(u, c) + V(u / L) (E(c) - B(L, c))
 * ```
 *
 * `V` is 0 with its first two derivatives at the loop and 1 with them zero at
 * the rail, so `S` keeps the strip's loop edge and its cross 2-jets at both
 * edges and ends on `E(c)` itself. The displacement `E - B(L, .)` vanishes at
 * every column and is the strip's interpolation error between them. Every
 * derivative is the chain rule on the child's 2-jet, the rail's and the
 * correspondence's.
 */
export namespace AutoMovieEngineConstructionSplitEdge {
  /**
   * Carry a column strip's end edge onto its child's rail curve, or the reason
   * it cannot be.
   *
   * @param strip The column strip's surface, chart `(station mm, clock rad)`.
   * @param length The strip's span, mm.
   * @param child The child's skin.
   * @param rail The rail's station at a child phase with two derivatives
   *   (`IAutoMovieConstructionSkinCut.ICut.at`).
   * @param childPhases The child's phase at each column, unwrapped along the
   *   clock.
   * @param start The loop's own curve at a band clock with its first and second
   *   clock derivatives (the host's ring on an arc, the shared seam on a seam),
   *   or absent to keep the strip's loop edge. With it the band's loop edge is
   *   that curve at every clock, carried by the complementary weight `1 - V`,
   *   so two bands that read one seam share its points and tangents between
   *   columns as well as at them; the curve's tangent turns at a fork, where
   *   the loop has its corner.
   * @returns The carried band, or the refusal.
   */
  export function carried(
    strip: IAutoMovieSolidSurface,
    length: number,
    child: IAutoMovieSolidSurface,
    rail: (psi: number) => [number, number, number],
    childPhases: readonly number[],
    start?: (clock: number) => IAutoMovieConstructionBandEdge.ILoopJet,
  ): IAutoMovieResult<IAutoMovieConstructionBandEdge> {
    const n: number = childPhases.length;
    const turn: number = 2 * Math.PI;
    const sense: number = Math.sign(childPhases[n - 1]! - childPhases[0]!);
    const delta: IAutoMovieConstructionPortField.IField = AutoMovieEngineConstructionPortField.periodic(
      childPhases.map(
        (phase: number, k: number): number => phase - (sense * turn * k) / n,
      ),
    );
    if (
      !(
        sense !== 0 &&
        (sense > 0 ? 1 + delta.slopes[0] > 0 : 1 - delta.slopes[1] > 0)
      )
    )
      return {
        success: false,
        reason:
          "the child's phase between the band's columns does not advance with its clock",
      };

    /*
     * The child's phase at a band clock with two derivatives.
     */
    function phase(c: number): [number, number, number] {
      const [x, x1, x2]: [number, number, number] = delta.at(c);
      return [sense * c + x, sense + x1, x2];
    }

    /*
     * The child's point on its rail at a band clock with its first and second
     * clock derivatives.
     */
    function edge(c: number): ICarriedEdgeResult {
      const [chi, chi1, chi2]: [number, number, number] = phase(c);
      const [r, r1, r2]: [number, number, number] = rail(chi);
      const j: IAutoMovieSolidSurface.IJet = child.jet(r, chi);
      const along: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.combine([
        [r1, j.u],
        [1, j.v],
      ]);
      const bend: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.combine([
        [r1 * r1, j.uu],
        [2 * r1, j.uv],
        [1, j.vv],
        [r2, j.u],
      ]);
      return {
        p: [j.p[0], j.p[1], j.p[2]],
        d1: AutoMovieEngineSolidVector.combine([[chi1, along]]),
        d2: AutoMovieEngineSolidVector.combine([
          [chi1 * chi1, bend],
          [chi2, along],
        ]),
      };
    }
    const value: IAutoMovieConstructionBandEdge = {
      surface: {
        name: strip.name,
        orientation: strip.orientation,
        ...(strip.period === undefined ? {} : { period: strip.period }),
        ...(strip.domain === undefined ? {} : { domain: strip.domain }),
        jet: (u: number, c: number): IAutoMovieSolidSurface.IJet => {
          const base: IAutoMovieSolidSurface.IJet = strip.jet(u, c);
          const s: number = u / length;
          const V: number = s * s * s * (10 - 15 * s + 6 * s * s);
          const V1: number = (30 * s * s * (1 - s) * (1 - s)) / length;
          const V2: number =
            (60 * s * (1 - s) * (1 - 2 * s)) / (length * length);
          const zero: AutoMovieVector3Tuple = [0, 0, 0];

          // Each edge's displacement onto its owner's curve; its weight vanishes with its first two derivatives at the other edge.
          let [D, D1, D2]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [zero, zero, zero];
          if (s !== 0) {
            const last: IAutoMovieSolidSurface.IJet = strip.jet(length, c);
            const E: { p: AutoMovieVector3Tuple; d1: AutoMovieVector3Tuple; d2: AutoMovieVector3Tuple } = edge(c);
            [D, D1, D2] = [
              AutoMovieEngineSolidVector.sub(E.p, last.p),
              AutoMovieEngineSolidVector.sub(E.d1, last.v),
              AutoMovieEngineSolidVector.sub(E.d2, last.vv),
            ];
          }
          let [A, A1, A2]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [zero, zero, zero];
          if (start !== undefined && s !== 1) {
            const first: IAutoMovieSolidSurface.IJet = strip.jet(0, c);
            const E: IAutoMovieConstructionBandEdge.ILoopJet = start(c);
            [A, A1, A2] = [
              AutoMovieEngineSolidVector.sub(E.p, first.p),
              AutoMovieEngineSolidVector.sub(E.d1, first.v),
              AutoMovieEngineSolidVector.sub(E.d2, first.vv),
            ];
          }
          return {
            p: AutoMovieEngineSolidVector.combine([
              [1, base.p],
              [V, D],
              [1 - V, A],
            ]),
            u: AutoMovieEngineSolidVector.combine([
              [1, base.u],
              [V1, D],
              [-V1, A],
            ]),
            v: AutoMovieEngineSolidVector.combine([
              [1, base.v],
              [V, D1],
              [1 - V, A1],
            ]),
            uu: AutoMovieEngineSolidVector.combine([
              [1, base.uu],
              [V2, D],
              [-V2, A],
            ]),
            uv: AutoMovieEngineSolidVector.combine([
              [1, base.uv],
              [V1, D1],
              [-V1, A1],
            ]),
            vv: AutoMovieEngineSolidVector.combine([
              [1, base.vv],
              [V, D2],
              [1 - V, A2],
            ]),
          };
        },
      },
      rail: (c: number): [number, number] => {
        const chi: number = phase(c)[0];
        return [rail(chi)[0], chi];
      },
      clock: (target: number): number =>
        invertConstructionRailPhase(phase, sense, turn, target),
    };
    return { success: true, value };
  }

  interface ICarriedEdgeResult {
    p: AutoMovieVector3Tuple;
    d1: AutoMovieVector3Tuple;
    d2: AutoMovieVector3Tuple;
  }
}
