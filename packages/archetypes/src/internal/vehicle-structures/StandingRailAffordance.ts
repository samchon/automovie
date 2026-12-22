/**
 * The fittings of a standing passenger, by id:
 *
 * - `overheadRail`: the rail's hand line, gripped from below, `+X` along the
 *   vehicle.
 * - `strapHandle1` and on: each strap's grip bar, `+Y` up into its loop and
 *   `+X` along the vehicle, riding the strap.
 * - `strapPendulum1` and on: each strap's swing about the rail, a positive
 *   travel swinging it toward `+X` of the vehicle.
 * - `stopButton`: the stop request, pressed into its housing on a pole beside
 *   a doorway.
 */
export type StandingRailAffordance =
  | "overheadRail"
  | "stopButton"
  | `strapHandle${number}`
  | `strapPendulum${number}`;
