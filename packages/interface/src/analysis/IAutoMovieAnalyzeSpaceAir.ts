import type { IAutoMovieSpaceAirRequest } from "./IAutoMovieSpaceAirRequest";

/** Data and callback contracts shared by the AnalyzeSpaceAir operations. */
export namespace IAutoMovieAnalyzeSpaceAir {
  /**
   * Solve one space's ventilation; the air itself is not solved.
   *
   * Closed forms, checked against hand arithmetic: air change rate `n = 3600 *
   * Q / V`, outdoor air per person `1000 * Q / N`, and steady contaminant `C =
   * Co + 1e6 * N * G / Q`. Each rate divides first when its product would pass
   * binary64.
   *
   * Air stagnation and velocity fields need a flow solution, so both are
   * `unsupported` metrics. A zero supply flow leaves the concentration a gap:
   * with occupant generation it rises without bound, otherwise it stays where
   * it starts. Throws on a malformed request; the run is always `solved` with
   * no spatial samples.
   */
  export interface IProps {
    /** Study to solve; validated in full before any arithmetic. */
    request: IAutoMovieSpaceAirRequest;
  }
}
