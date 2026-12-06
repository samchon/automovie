import type { IAutoMovieMotionHumanPerformanceState, IAutoMovieMotionHumanBallPlay, IAutoMovieMotionHumanPropFlight, IAutoMovieMotionHumanBallPlayHold, AutoMovieHumanSide } from "@automovie/interface";
import { prepareReadHumanGrips } from "../../human-contact-windows/prepareReadHumanGrips";

import { prepareFlights as humanPropFlightPrepareFlights } from "../../human-performance-reading/human-prop-flight/prepareFlights";
import { contact as humanBallPlayContact } from "./contact";
import { start as humanBallPlayStart } from "./start";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";

/*
 * Read one ball's play from a placed performance and test it against the gates
 * a sport credits (a hoop, a goal mouth, a cup).
 *
 * `read` joins the ball's hand grips into possessions and merges them with its
 * engine flights, so the same prop's custody and travel are one film-ordered
 * log. `crossing` scans the displayed ball, the frame every consumer renders,
 * for the first passage through a gate toward its credited side.
 */

/**
 * The ball's holds, launches and contacts in film order.
 * Parameter self: The placed performance.
 * Parameter ball: Scene subject id of the ball.
 * Returns: The play; empty events for a ball never held or launched.
 */
export function read(
  self: IHumanPerformanceState,
  ball: string,
): IAutoMovieMotionHumanBallPlay {
  const events: IAutoMovieMotionHumanBallPlay.IEvent[] = [];

  // A possession is one performer's unbroken custody: hand grips by the
  // same performer that overlap or touch (a pickup handing over to a
  // two-hand pass hold) join into one span.
  const grips: IAutoMovieMotionHumanPerformanceState.IGrip[] =
    prepareReadHumanGrips(self, ball)()
      .filter(
        (grip: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
          grip.bone === undefined && grip.mount === undefined,
      )
      .sort(
        (
          a: IAutoMovieMotionHumanPerformanceState.IGrip,
          b: IAutoMovieMotionHumanPerformanceState.IGrip,
        ): number => a.start - b.start,
      );
  // A launch ends a possession: a grip that closes after the ball left the
  // hand begins a new one, however the hands' windows overlap (a dribbler
  // releasing and gathering the bounce).
  const flights: readonly IAutoMovieMotionHumanPropFlight.IFlight[] =
    humanPropFlightPrepareFlights(self, ball)();
  let flight: number = 0;
  let latestLaunch: number = -Infinity;
  let open: IAutoMovieMotionHumanBallPlayHold | undefined;
  for (const grip of grips) {
    while (flight < flights.length && flights[flight]!.launch <= grip.start)
      latestLaunch = flights[flight++]!.launch;
    if (
      open !== undefined &&
      open.subject === grip.subject &&
      grip.start <= open.end &&
      latestLaunch <= open.start
    ) {
      open.end = Math.max(open.end, grip.end);
      if (!open.hands.includes(grip.side)) open.hands.push(grip.side);
      continue;
    }
    open = {
      kind: "hold",
      subject: grip.subject,
      hands: [grip.side],
      start: grip.start,
      end: grip.end,
      caught: grip.caught !== undefined,
    };
    events.push(open);
  }
  for (const event of events)
    if (event.kind === "hold")
      event.hands.sort(
        (a: AutoMovieHumanSide, b: AutoMovieHumanSide): number =>
          a.localeCompare(b),
      );
  for (const flight of flights) {
    events.push({
      kind: "launch",
      time: flight.launch,
      subject: flight.source.subject,
      action: flight.source.name,
      point: flight.projectile.origin,
      velocity: flight.projectile.velocity,
    });
    if (flight.contact !== undefined)
      events.push(humanBallPlayContact(flight.end, flight.contact));

    // A continuation leg is timed from its flight's launch.
    for (const leg of flight.legs ?? [])
      if (leg.contact !== undefined)
        events.push(humanBallPlayContact(flight.launch + leg.end, leg.contact));
  }
  events.sort(
    (
      a: IAutoMovieMotionHumanBallPlay.IEvent,
      b: IAutoMovieMotionHumanBallPlay.IEvent,
    ): number => humanBallPlayStart(a) - humanBallPlayStart(b),
  );
  return { ball, events };
}
