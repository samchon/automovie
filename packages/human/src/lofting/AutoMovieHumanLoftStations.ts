import { AutoMovieEngineLoftStations } from "@automovie/engine";
import type { IAutoMovieLoftChain } from "@automovie/interface";

/**
 * Tessellation stations of a chain: where its rings are generated.
 *
 * Every principal layer inside the range is always a station, since it is a
 * shape event. Each remaining interval is split at its midpoint while the
 * section at the midpoint deviates from the straight chord between its two end
 * sections by more than `tolerance` mm at any probe phase; both halves are then
 * examined the same way. The chord deviation is the physical error a flat band
 * of triangles would make there, so the rule refines curved stretches and
 * leaves straight ones coarse. `depth` bounds the recursion, so a pathological
 * interval yields an explicit coarse band instead of unbounded work.
 */
export namespace AutoMovieHumanLoftStations {
  /**
   * Default pitch in millimetres. ESTIMATE for the broad body: use the
   * same starting spacing along the course and around a conic section for approximately
   * square cells on gently turning surfaces. The chord and turn rules refine
   * tighter features by geometric deflection.
   */
  export const BODY_PITCH_MM: number = 4;
  /**
   * Stations between `from` and `to` by recursive bisection.
   *
   * @param chain Chain to tessellate.
   * @param from First station.
   * @param to Last station.
   * @param tolerance Largest chord deviation of a band, mm.
   * @param depth Largest bisection depth.
   * @returns Increasing stations including both ends.
   */
  export function bisect(
    chain: IAutoMovieLoftChain,
    from: number,
    to: number,
    tolerance: number,
    depth: number = 8,
  ): number[] {
    return AutoMovieEngineLoftStations.bisect(chain, from, to, tolerance, depth);
  }
}
