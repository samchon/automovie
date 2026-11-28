import type {
  IAutoMovieCurveLengthQuadrature64,
  IAutoMovieMeasureCurveLength64,
} from "@automovie/interface";

import {
  GAUSS_LEGENDRE_8_NODES,
  GAUSS_LEGENDRE_8_WEIGHTS,
} from "./internal/gaussLegendre8";

/**
 * Internal shared GL8 computation for original curve derivatives, with numeric
 * observations separated from each public length owner's admission policy. This
 * module is not re-exported by the curve barrel or a scalar integrator.
 */
export namespace AutoMovieEngineCurveLengthQuadrature64 {
  /**
   * Observe two bounded composite rules without choosing the public policy.
   * Callers admit nonempty pieces, increasing representable domains and integer
   * K in [1,1024]. Derivatives use mm per domain-parameter unit. Zero speed is
   * valid. Endpoint reads are requested only by the strict owner; the legacy
   * cubic owner keeps its original interior-only finite-final test. Callback
   * exceptions propagate, while arithmetic observations accompany the actual
   * computed coarse/fine sums. Their difference is not an error bound.
   */
  export function measure(
    pieces: IAutoMovieMeasureCurveLength64.IPieces,
    subdivisions: number,
    endpoints: boolean,
  ): IAutoMovieCurveLengthQuadrature64.IMeasureResult {
    let overflowedDerivative: boolean = false;
    let underflowingContribution: boolean = false;
    let overflowedContribution: boolean = false;
    let collapsedNode: boolean = false;
    if (endpoints)
      for (const piece of pieces) {
        speed(piece.derivative, piece.domain.start);
        speed(piece.derivative, piece.domain.end);
      }
    const coarseMm: number = integral(subdivisions);
    const fineMm: number = integral(2 * subdivisions);
    return {
      coarseMm,
      fineMm,
      overflowedDerivative,
      underflowingContribution,
      overflowedContribution,
      collapsedNode,
    };

    /*
     * Observe each original norm without applying either public owner's failure
     * policy.
     */
    function speed(
      read: (parameter: number) => readonly [number, number, number],
      parameter: number,
    ): number {
      const derivative: readonly [number, number, number] = read(parameter);
      const value: number = Math.hypot(
        derivative[0],
        derivative[1],
        derivative[2],
      );
      // A finite XYZ derivative can overflow its speed.
      overflowedDerivative ||= value === Infinity;
      return value;
    }

    /*
     * Keep local [0,1] cubic arithmetic and accumulation unchanged, including
     * underflow observations.
     */
    function integral(count: number): number {
      let length: number = 0;
      for (const piece of pieces) {
        const {
          start: a,
          end: b,
        }: IAutoMovieMeasureCurveLength64.IPieces[number]["domain"] =
          piece.domain;
        const width: number = b - a;
        for (let interval: number = 0; interval < count; ++interval) {
          const low: number = a + width * (interval / count);
          const high: number = a + width * ((interval + 1) / count);
          for (let i: number = 0; i < GAUSS_LEGENDRE_8_NODES.length; ++i) {
            const unit: number =
              (interval + (GAUSS_LEGENDRE_8_NODES[i]! + 1) / 2) / count;
            const parameter: number = a + width * unit;
            collapsedNode ||= parameter <= low || parameter >= high;

            // Arithmetic collapse must not send a strict source callback
            // outside its closed chart; it is reported as a collapsed node.
            if (parameter < a || parameter > b) {
              collapsedNode = true;
              continue;
            }
            const value: number = speed(piece.derivative, parameter);
            const contribution: number =
              (GAUSS_LEGENDRE_8_WEIGHTS[i]! * value * width) / (2 * count);
            underflowingContribution ||= value > 0 && contribution === 0;
            // Detects overflow of this code's own weighted product, not an
            // invalid input.
            overflowedContribution ||= contribution === Infinity;
            length += contribution;
          }
        }
      }
      return length;
    }
  }
}
