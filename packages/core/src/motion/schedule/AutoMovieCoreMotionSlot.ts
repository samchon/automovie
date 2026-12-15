import type { IAutoMovieMotionSlot } from "@automovie/interface";

import {
  prepareAdmit as prepareAdmitImplementation,
} from "../../internal/keyframes/prepareMotionSlots";

/**
 * The occupancy ledger: admits claims on the slots entities declare, after the
 * claim, occupy and release rule of Unreal's Smart Objects.
 *
 * Grips, seats, stirrups, pedals, reins, handles, hitches and sockets all go
 * through it, so two holders never use one handle at once and a bench never
 * seats more than it holds.
 */
export namespace AutoMovieCoreMotionSlot {
  /**
   * Prepare the admission of claims on declared slots, in film seconds.
   *
   * Each claim must name a declared slot, by its entity and site, whose roles
   * include the claim's role; otherwise the claim is refused as `role`. Then,
   * slot by slot in declaration order, the claims are swept in time over
   * half-open windows (a window closing at a second does not overlap one
   * opening then; at equal seconds closings go first, then openings in claim
   * order). Where more claims are open at once than the slot's `capacity`, the
   * verdict is `capacity` with the open claims, the one beyond capacity last;
   * where the open claims' `weight` sums past the slot's `load`, it is `load`
   * with those claims. The first refusal in that order is returned, so the
   * verdict is the same for the same input every time.
   *
   * @param slots The declared slots.
   * @returns The admission of a set of claims, in film seconds: success, or the
   *   first refusal.
   */
  export function prepareAdmit(
    slots: IAutoMovieMotionSlot.IAdmit["slots"],
  ): (
    claims: IAutoMovieMotionSlot.IAdmit["claims"],
  ) => IAutoMovieMotionSlot.IAdmission {
    return prepareAdmitImplementation(slots);
  }
}
