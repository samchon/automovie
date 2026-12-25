import type { IAutoMovieLoftContract } from "@automovie/interface";

import * as implementation from "../../internal/loft/engineLoftContract";

/**
 * Checked values chains and seams exchange; failed checks throw a message
 * naming the producer and the violated local premise.
 *
 * TypeScript's `number` states neither finiteness nor order, so a shared module
 * that assumes them (a natural spline dividing by its station gaps, a chain
 * builder dating its layers) fails far from the producer that broke the
 * assumption: a head chain whose layers stood 0.05 mm apart swung its spline
 * into lobes hundreds of millimetres wide, and the failure surfaced only in the
 * skin chart. The brand records an intended checking boundary in TypeScript; a
 * cast can bypass it and mutating a borrowed input can invalidate it.
 *
 * - Stations: finite, strictly increasing by at least a stated step, in
 *   millimetres; at least two.
 * - Jet: finite numbers within a stated magnitude (a layer's values, slopes or
 *   curvatures per millimetre of station).
 * - Ring: finite points `[x, y, z]` in millimetres whose projection on the
 *   horizontal plane encloses a non-zero area.
 *
 * Every check throws; none clamps, so a broken producer is named where it broke
 * the contract.
 */
export namespace AutoMovieGeometryLoftContract {
  /**
   * Stations checked against their contract.
   *
   * @param producer The chain or seam that made them, for the message.
   * @param values Stations, millimetres.
   * @param least Least rise between two stations, millimetres, positive and
   *   finite.
   * @returns The same values, branded.
   * @throws When fewer than two, or one rises by less than `least`.
   */
  export function stations(
    producer: string,
    values: readonly number[],
    least: number,
  ): IAutoMovieLoftContract.IStations {
    return implementation.stations(producer, values, least);
  }

  /**
   * Numbers checked to be within a magnitude.
   *
   * @param producer The chain, layer and quantity, for the message.
   * @param values The numbers.
   * @param bound Largest magnitude accepted; callers requiring entries pass a
   *   positive bound.
   * @returns The same values, branded.
   * @throws When an entry exceeds `bound`.
   */
  export function jet(
    producer: string,
    values: readonly number[],
    bound: number,
  ): IAutoMovieLoftContract.IJet {
    return implementation.jet(producer, values, bound);
  }

  /**
   * A ring checked to have a non-zero horizontal area (the shoelace sum of its
   * points in `x` and `z`).
   *
   * @param producer The chain that made it, for the message.
   * @param layer The ring's layer index, for the message.
   * @param points The ring's points in order, millimetres.
   * @returns The same points, branded.
   * @throws When the ring encloses no area.
   */
  export function ring(
    producer: string,
    layer: number,
    points: readonly (readonly [number, number, number])[],
  ): IAutoMovieLoftContract.IRing {
    return implementation.ring(producer, layer, points);
  }

  /**
   * A least rise between two layers of a chain built from rings, mm, for a
   * producer that has no measure of its own to pass to {@link stations}. It is
   * chosen, and no function here applies it. A chain made by a spline takes
   * {@link splineGap}, which follows from its own span.
   */
  export const LEAST_LAYER_GAP = implementation.LEAST_LAYER_GAP;

  /**
   * Least rise between two stations of a chain made C2 by its natural spline,
   * as a share of the stations' whole span: the spline divides by the gaps and
   * their squares. A millionth is a relative spacing policy for the supported
   * physical scales (a micrometre on a metre-long part, a nanometre on a
   * millimetre-long one), not a proof against overflow or underflow at every
   * finite double scale.
   */
  export const SPLINE_GAP_SHARE = implementation.SPLINE_GAP_SHARE;

  /**
   * The least rise between two stations of a spline chain over these stations.
   *
   * @param values The stations, increasing, at least two.
   * @returns {@link SPLINE_GAP_SHARE} Of their span, mm.
   */
  export function splineGap(values: readonly number[]): number {
    return implementation.splineGap(values);
  }

  /**
   * Largest magnitude of a station jet that the contract accepts: the largest
   * finite double. A jet checked against it is finite; a producer with a
   * tighter physical bound passes its own.
   */
  export const FINITE = implementation.FINITE;
}
