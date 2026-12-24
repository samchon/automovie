import type { IAutoMovieLoftChain } from "../../geometry/loft/IAutoMovieLoftChain";


/*
 * The ascending stations a chain's guides and axis are sampled at, with the
 * layer ordinal of each station that is a principal layer.
 *
 * The knots are the low end, every layer station inside the range and the high
 * end, without repeats; between consecutive knots the interval is cut into
 * `steps` equal parts. A layer on an end of the range gives that end its
 * ordinal.
 * Parameter layers: The chain's layers, stations strictly increasing.
 * Parameter low: Lowest owned station, mm.
 * Parameter high: Highest owned station, mm, at least `low`.
 * Parameter steps: Subdivisions of each interval between knots, a positive whole
 * number.
 * Returns: The stations in millimetres and, index for index, the layer ordinal
 * or -1 for a station that is not a layer.
 */
export function sampleConstructionCurvesStationsOf(
  layers: IAutoMovieLoftChain.ILayer[],
  low: number,
  high: number,
  steps: number,
): [number[], number[]] {
  /*
   * Knot stations, starting at the low end.
   */
  const knots: number[] = [low];

  /*
   * Layer ordinal of each knot, or -1.
   */
  const owners: number[] = [-1];
  for (let ordinal: number = 0; ordinal < layers.length; ++ordinal) {
    /*
     * This layer's station, mm.
     */
    const station: number = layers[ordinal]!.y;
    if (station < low || station > high) continue;
    if (station === knots[knots.length - 1])
      owners[owners.length - 1] = ordinal;
    else {
      knots.push(station);
      owners.push(ordinal);
    }
  }
  if (high > knots[knots.length - 1]!) {
    knots.push(high);
    owners.push(-1);
  }

  /*
   * Every sampled station, ascending.
   */
  const stations: number[] = [knots[0]!];

  /*
   * Layer ordinal of each sampled station, or -1.
   */
  const ordinals: number[] = [owners[0]!];
  for (let k: number = 1; k < knots.length; ++k) {
    /*
     * Lower knot of this interval.
     */
    const from: number = knots[k - 1]!;

    /*
     * Upper knot of this interval, written as itself so a layer station is not
     * rounded.
     */
    const to: number = knots[k]!;
    for (let j: number = 1; j < steps; ++j) {
      stations.push(from + ((to - from) * j) / steps);
      ordinals.push(-1);
    }
    stations.push(to);
    ordinals.push(owners[k]!);
  }
  return [stations, ordinals];
}
