import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanDanceFootKey,
} from "@automovie/interface";

/*
 * A dance's flights: the spans where neither foot bears between its keys, from
 * the end of the borne spans covered so far to the next borne key, each bearing
 * key bearing from its arrival to its leave, cut at the dance's end.
 * Parameter keys: Each foot's keys.
 * Parameter end: The dance's last second.
 * Returns: The flights, in order.
 */
export function tapDanceFlights(
  keys: Record<AutoMovieHumanSide, readonly tapDanceFlights.IKey[]>,
  end: number,
): tapDanceFlights.IFlight[] {
  function spans(
    list: readonly tapDanceFlights.IKey[],
  ): tapDanceFlights.IFlight[] {
    return list
      .filter((k: tapDanceFlights.IKey): boolean => k.bears)
      .map(
        (k: tapDanceFlights.IKey): tapDanceFlights.IFlight => ({
          start: k.time,
          end: Math.min(end, k.leave),
        }),
      );
  }
  const borne: tapDanceFlights.IFlight[] = [
    ...spans(keys.left),
    ...spans(keys.right),
  ].sort(
    (a: tapDanceFlights.IFlight, b: tapDanceFlights.IFlight): number =>
      a.start - b.start,
  );
  const flights: tapDanceFlights.IFlight[] = [];
  let covered: number = 0;
  for (const span of borne) {
    if (span.start > covered + 1e-9)
      flights.push({ start: covered, end: span.start });
    covered = Math.max(covered, span.end);
  }
  return flights;
}

/*
 * A dance's flight and the hips' rise on it.
 */
export namespace tapDanceFlights {
  /*
   * What a flight reads of a foot key.
   */
  export type IKey = Pick<
    IAutoMovieMotionHumanDanceFootKey,
    "time" | "leave" | "bears"
  >;

  /*
   * A span with no foot bearing.
   */
  export interface IFlight {
    /*
     * When the last bearing foot leaves.
     */
    start: number;

    /*
     * When the next lands.
     */
    end: number;
  }

  /*
   * Prepare the hips' rise on the ballistic arc of the flight a second is in,
   * `4 (g T² / 8) u (1 − u)` over a flight of `T` seconds: none outside every
   * flight.
   * Parameter flights: The flights, in order.
   * Returns: The rise at a second `t`, metres.
   */
  export function prepareHop(
    flights: readonly IFlight[],
  ): (t: number) => number {
    const arcs: { start: number; end: number; span: number; peak: number }[] =
      flights.map(
        (
          f: IFlight,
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
}
