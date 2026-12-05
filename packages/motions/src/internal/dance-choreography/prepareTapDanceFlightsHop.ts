import { AutoMovieEngineGravity } from "@automovie/engine";

import type { ITapDanceFlightsFlight } from "./ITapDanceFlightsFlight";

/**
 * Prepare the hips' rise on the ballistic arc of the flight a second is in,
 * `4 (g T² / 8) u (1 − u)` over a flight of `T` seconds: none outside every
 * flight.
 * Parameter flights: The flights, in order.
 * Returns: The rise at a second `t`, metres.
 */
export function prepareTapDanceFlightsHop(
  flights: readonly ITapDanceFlightsFlight[],
): (t: number) => number {
  const arcs: { start: number; end: number; span: number; peak: number }[] =
    flights.map(
      (
        f: ITapDanceFlightsFlight,
      ): { start: number; end: number; span: number; peak: number } => {
        const span: number = f.end - f.start;
        return {
          start: f.start,
          end: f.end,
          span,
          peak: 4 * ((AutoMovieEngineGravity.STANDARD * span * span) / 8),
        };
      },
    );
  return (t: number): number => {
    for (const arc of arcs)
      if (arc.start <= t && t < arc.end) {
        const u: number = (t - arc.start) / arc.span;
        return arc.peak * u * (1 - u);
      }
    return 0;
  };
}
