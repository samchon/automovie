import type {
  IAutoMovieInteractionEvent,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPropFlight,
} from "@automovie/interface";

import { preparePlaced as humanPerformanceHoldPreparePlaced } from "../human-contact-windows/human-performance-hold/preparePlaced";
import { seat as humanPerformanceHoldSeat } from "../human-contact-windows/human-performance-hold/seat";
import { solve as humanPerformanceHitsSolve } from "../human-hit-resolution/human-performance-hits/solve";
import { settleHumanSegments } from "../limb-swivel/settleHumanSegments";
import { prepareHumanPropFrame } from "../object-grips/prepareHumanPropFrame";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { IHumanPersonGripSources } from "../prop-custody/IHumanPersonGripSources";
import { collectHumanGrips } from "../prop-custody/collectHumanGrips";
import { indexHumanGripSources } from "../prop-custody/indexHumanGripSources";
import { prepareSelectFixedHumanCustody } from "../prop-custody/prepareSelectFixedHumanCustody";
import { prepareSelectHumanFlight } from "../prop-custody/prepareSelectHumanFlight";
import { solveHumanPerformanceSoft } from "../soft-prop-boundary/solveHumanPerformanceSoft";
import { beginHumanTether } from "../tethered-props/beginHumanTether";
import { prepareSweep as humanPropFlightPrepareSweep } from "./human-prop-flight/prepareSweep";
import type { IGripSeats } from "./prepare-human-performance/IGripSeats";
import { placeGripArrivals } from "./prepare-human-performance/placeGripArrivals";
import { prepareFlightGripSeats } from "./prepare-human-performance/prepareFlightGripSeats";
import { prepareHands } from "./prepare-human-performance/prepareHands";
import { verify } from "./prepare-human-performance/verify";

/**
 * Prepare a resolved performance, each stage once: each prop's articulation
 * writers; its grip, worn and mounted spans with the offset each keeps from its
 * start in film order; its flights; the offset each hand arrives at; and its
 * reader, which only selects a second's custody and transforms. Then the
 * actions, what each verifies on the display, and each hand span's hand
 * trajectory, which a held prop rides from then on. The soft props' lattices and
 * the hit record are read through those.
 *
 * A held prop follows the displayed hand where the placed pose is independent
 * of live frames. Other grips ride a prepared trajectory so their prop reads
 * cannot recurse through a posture.
 * Parameter self: The resolved performance, every action placed.
 * Returns: Every hit of the placed performance in time order.
 */
export function prepareHumanPerformance(
  self: IHumanPerformanceState,
): readonly IAutoMovieInteractionEvent[] {
  for (const { tethered } of self.props)
    for (const tied of tethered)
      tied.start = beginHumanTether(self, tied.tether);
  // Every action is placed, so each carried prop's declarations are indexed
  // once before any grip is seated.
  const carried: ReadonlySet<string> = new Set(
    self.props.flatMap(({ prop }): string[] =>
      prop.fixed === true ? [] : [prop.subject],
    ),
  );
  const gripSources:
    | ReadonlyMap<string, readonly IHumanPersonGripSources[]>
    | undefined =
    carried.size === 0
      ? undefined
      : indexHumanGripSources(self.people, carried);
  const seats: IGripSeats[] = [];
  const held: readonly IAutoMovieMotionHumanPerformanceState.IGrip[][] =
    self.props.map(
      (
        state: IAutoMovieMotionHumanPerformanceState.IPropState,
        index: number,
      ): IAutoMovieMotionHumanPerformanceState.IGrip[] => {
        const subject: string = state.prop.subject;
        const rebind: (() => void)[] = [];
        const grips: IAutoMovieMotionHumanPerformanceState.IGrip[] =
          collectHumanGrips(self, subject, state.prop, rebind, gripSources);
        state.grips = grips;
        // Custody times stay fixed while the grip offsets and hands settle.
        if (state.prop.motion === undefined)
          state.custody = prepareSelectFixedHumanCustody(grips);
        const unseated: readonly IAutoMovieMotionHumanPerformanceState.IGrip[] =
          grips.filter((grip) => grip.offset === undefined);
        if (unseated.length !== 0 || rebind.length !== 0)
          seats.push({ index, rebind, unseated });
        for (const grip of unseated) {
          // The remainder is seated as its incoming flight ends, in the
          // same sweep that publishes the flight before the next release.
          if (grip.caught !== undefined || grip.rebound !== undefined) break;
          grip.offset = humanPerformanceHoldSeat(self, subject, grips, grip);
        }
        return grips;
      },
    );
  const flown: readonly (readonly IAutoMovieMotionHumanPropFlight.IFlight[])[] =
    self.props.map(
      (
        state: IAutoMovieMotionHumanPerformanceState.IPropState,
      ): readonly IAutoMovieMotionHumanPropFlight.IFlight[] => {
        const grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[] =
          state.grips!;
        const seat: ((flight: IAutoMovieMotionHumanPropFlight.IFlight) => void) | undefined =
          prepareFlightGripSeats(self, state.prop.subject, grips);
        const flights: readonly IAutoMovieMotionHumanPropFlight.IFlight[] =
          humanPropFlightPrepareSweep(self, state, seat)();
        state.flights =
          (): readonly IAutoMovieMotionHumanPropFlight.IFlight[] => flights;
        state.activeFlight = prepareSelectHumanFlight(flights, true);
        for (const grip of grips)
          if (grip.offset === undefined)
            grip.offset = humanPerformanceHoldSeat(self, state.prop.subject, grips, grip);
        return flights;
      },
    );
  for (const [i, { prop }] of self.props.entries())
    placeGripArrivals(self, prop.subject, held[i]!);
  const frames: ReturnType<typeof prepareHumanPropFrame>[] = [];
  for (const [i, state] of self.props.entries()) {
    const prepared: ReturnType<typeof prepareHumanPropFrame> =
      prepareHumanPropFrame(self, state, held[i]!, flown[i]!, state.custody);
    frames.push(prepared);
    state.frame = prepared.frame;
  }

  settleHumanSegments(self);
  for (const { rebind } of seats) for (const bind of rebind) bind();
  verify(self);
  const exact: readonly boolean[] = prepareHands(self, held);
  // Displaced grips and exact attachments seat against the final hand. The
  // provisional seats remain available while segment preparation reads props.
  const settled: readonly IGripSeats[] = seats.filter(
    ({ index, rebind }: IGripSeats): boolean =>
      exact[index] === true || rebind.length !== 0,
  );
  for (const { index, unseated } of settled) {
    const state: IAutoMovieMotionHumanPerformanceState.IPropState = self.props[index]!;
    const placed: ReturnType<typeof humanPerformanceHoldPreparePlaced> =
      humanPerformanceHoldPreparePlaced(self, state.prop.subject);
    state.frame = (t, own, path = []) => placed(t, own, path);
    for (const grip of unseated) grip.offset = undefined;
  }
  for (const { index, unseated } of settled) {
    const state: IAutoMovieMotionHumanPerformanceState.IPropState = self.props[index]!;
    const subject: string = state.prop.subject;
    const grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[] = held[index]!;
    for (const grip of unseated)
      grip.offset = humanPerformanceHoldSeat(self, subject, grips, grip);
    placeGripArrivals(self, subject, grips);
    const prepared: ReturnType<typeof prepareHumanPropFrame> =
      prepareHumanPropFrame(self, state, grips, flown[index]!, state.custody);
    frames[index] = prepared;
    state.frame = prepared.frame;
  }
  for (const [i, state] of self.props.entries()) {
    const settle: (() => IAutoMovieMotionHumanPerformanceState.IPropFrame) | undefined =
      frames[i]!.settle;
    if (settle !== undefined) state.frame = settle();
  }
  const hits: readonly IAutoMovieInteractionEvent[] =
    humanPerformanceHitsSolve(self);
  for (const state of self.props)
    if (state.prop.soft !== undefined)
      state.soft = solveHumanPerformanceSoft(self, state);
  return hits;
}
