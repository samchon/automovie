import { AutoMovieCoreMath } from "@automovie/core";
import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieMotionHumanSharedCarry,
  IAutoMovieMotionPropLaunch,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanObject } from "../../primitives/human/perform/AutoMovieMotionHumanObject";
import {
  findHumanProp,
} from "../action-placement";
import { displaceHumanHold } from "../human-contact-windows/displaceHumanHold";
import { prepareProp as humanPerformanceHoldPrepareProp } from "../human-contact-windows/human-performance-hold/prepareProp";
import { prepareFlights as humanPropFlightPrepareFlights } from "../human-performance-reading/human-prop-flight/prepareFlights";
import { prepareSelectHumanCustody } from "../prop-custody/prepareSelectHumanCustody";
import type { IHumanHoldSeat } from "./IHumanHoldSeat";
import { prepareHumanHoldCarrier } from "./prepareHumanHoldCarrier";

/**
 * The offset a span keeps its prop at from its carrier.
 *
 * A prop set exactly on its socket keeps the offset its action set it at
 * (`IAutoMovieMotionPropMount.offset`), as a parented node does. A window
 * opening on a hand that already holds the prop (a put down after a pick up)
 * keeps that grip's offset: the hand never re-seats what it holds, so no
 * action boundary moves the prop in the hand. Any other span seats the prop
 * where the previous carrier displayed it at closure, including the end of a
 * flight or shared carry.
 */
export function solveHumanHoldSeat(
  input: IHumanHoldSeat,
): IAutoMovieRigidTransform {
  const { state: self, prop: subject, grips, grip: w }: IHumanHoldSeat = input;
  if (w.offset !== undefined) return w.offset;
  const prop: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
    findHumanProp(self, subject);
  // A hand that takes the prop over from another carrier (a socket it rode,
  // a bone it was worn on: a blade the scabbard's slide guided out) holds it
  // where it actually closed on it, read from the displayed frames at
  // closure, never by an earlier grasp's offset, so the prop does not step at
  // the handover.
  const handed: IAutoMovieMotionHumanPerformanceState.IGrip | undefined =
    prepareSelectHumanCustody(
      grips.filter(
        (g: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
          g.start < w.start,
      ),
    )(w.start, false).active;
  const taken: boolean =
    handed !== undefined &&
    handed !== w &&
    (handed.mount !== undefined || handed.bone !== undefined);
  const episodes: readonly IAutoMovieMotionHumanSharedCarry.IPreparedEpisode[] | undefined =
    prop?.sharedCarry;
  let earlier: IAutoMovieMotionHumanPerformanceState.IGrip | undefined;
  if (
    w.bone === undefined &&
    w.mount === undefined &&
    w.caught === undefined &&
    w.rebound === undefined &&
    !taken
  )
    for (let i: number = grips.length - 1; i >= 0; --i) {
      const g: IAutoMovieMotionHumanPerformanceState.IGrip = grips[i]!;
      if (
        g.bone === undefined &&
        g.mount === undefined &&
        g.subject === w.subject &&
        g.side === w.side &&
        g.start < w.start &&
        g.end >= w.start &&
        !episodes?.some(
          (
            episode: IAutoMovieMotionHumanSharedCarry.IPreparedEpisode,
          ): boolean =>
            episode.end <= w.start && episode.start <= g.start && g.start < episode.end,
        )
      ) {
        earlier = g;
        break;
      }
    }
  if (earlier !== undefined) {
    const seat: IAutoMovieRigidTransform = solveHumanHoldSeat({
      ...input,
      grip: earlier,
    });
    return earlier.inHand === undefined
      ? seat
      : displaceHumanHold(earlier, seat, w.start, earlier.hand?.(w.start));
  }

  // A hand closure that ends flight seats where that flight actually arrived.
  // The ordinary prop reader switches owners at the endpoint and would read
  // the prior release while the incoming grip is still being seated.
  const expected: IAutoMovieMotionPropLaunch | undefined =
    input.flightEndpoint === undefined
      ? (w.caught?.launch ?? w.rebound)
      : undefined;
  const prepared: readonly IAutoMovieMotionHumanPropFlight.IFlight[] | undefined =
    expected === undefined ? undefined : prop?.flying;
  const flight: IAutoMovieMotionHumanPropFlight.IFlight | undefined =
    expected === undefined
      ? undefined
      : (prepared ?? humanPropFlightPrepareFlights(self, subject)(w.start)).find(
        (
          flown: IAutoMovieMotionHumanPropFlight.IFlight,
          i: number,
          all: readonly IAutoMovieMotionHumanPropFlight.IFlight[],
        ): boolean =>
          flown.launch < w.start &&
          flown.published === expected &&
          flown.supersededAt === w.start &&
          !((all[i + 1]?.launch ?? Infinity) <= w.start),
      );
  // Wear takes ownership at its opening instant. Seat it from the outgoing
  // side of that boundary, including the exact endpoint of an authored drive.
  // A read at the opening would select the very wear whose seat is being found.
  const outgoing: number = w.bone === undefined
    ? w.start
    : AutoMovieCoreMath.adjacentFloat64(w.start, false);
  const drive: IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan | undefined =
    w.bone === undefined ? undefined : prop?.driven?.at(outgoing);
  const before: IAutoMovieRigidTransform = input.flightEndpoint ?? flight?.frame(w.start) ?? (
    drive?.end === w.start
      ? drive.frame(w.start)
      : humanPerformanceHoldPrepareProp(self, subject)(outgoing)
  );
  const hand: IAutoMovieRigidTransform = prepareHumanHoldCarrier(self, w)(
    w.start,
    undefined,
    [...input.path, { subject, time: input.time }],
  );
  return AutoMovieMotionHumanObject.prepareClosure(hand)(before);
}
