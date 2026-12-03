import type { IAutoMovieMotionSlot } from "@automovie/interface";

/**
 * The occupancy ledger: admits claims on the slots entities declare, after the
 * claim, occupy and release rule of Unreal's Smart Objects.
 *
 * Grips, seats, stirrups, pedals, reins, handles, hitches and sockets all go
 * through it, so two holders never use one handle at once and a bench never
 * seats more than it holds.
 */
export namespace AutoMovieEngineMotionSlot {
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
    const sweeps: ((
      claims: readonly IAutoMovieMotionSlot.IClaim[],
    ) => IAutoMovieMotionSlot.IAdmission | null)[] = slots.map(
      (owned: IAutoMovieMotionSlot.IOwned) => prepareSweep(owned.slot),
    );
    return (
      claims: IAutoMovieMotionSlot.IAdmit["claims"],
    ): IAutoMovieMotionSlot.IAdmission => {
      const groups: IAutoMovieMotionSlot.IClaim[][] = slots.map(
        (): IAutoMovieMotionSlot.IClaim[] => [],
      );
      for (const claim of claims) {
        // The authored entity, site and role resolve to the declared slot here.
        const index: number = slots.findIndex(
          (owned: IAutoMovieMotionSlot.IOwned): boolean =>
            owned.entity === claim.entity && owned.slot.site === claim.site,
        );
        if (index < 0 || !slots[index]!.slot.roles.includes(claim.role))
          return { success: false, type: "role", claim };
        groups[index]!.push(claim);
      }
      for (let index: number = 0; index < slots.length; ++index) {
        const refusal: IAutoMovieMotionSlot.IAdmission | null = sweeps[index]!(
          groups[index]!,
        );
        if (refusal !== null) return refusal;
      }
      return { success: true };
    };
  }
}

interface IEvent {
  time: number;
  /* 0 closes, 1 opens: closings sort first at one second. */
  opens: 0 | 1;
  index: number;
}

/*
 * One slot's sweep. Events sort by second, then closings before openings,
 * then claim order, so the open set at every instant is a function of the
 * input alone.
 */
function prepareSweep(
  slot: IAutoMovieMotionSlot.ISlot,
): (
  claims: readonly IAutoMovieMotionSlot.IClaim[],
) => IAutoMovieMotionSlot.IAdmission | null {
  const { capacity, load }: IAutoMovieMotionSlot.ISlot = slot;
  return (
    claims: readonly IAutoMovieMotionSlot.IClaim[],
  ): IAutoMovieMotionSlot.IAdmission | null => {
    const events: IEvent[] = claims
      .flatMap(
        (claim: IAutoMovieMotionSlot.IClaim, index: number): IEvent[] => [
          { time: claim.start, opens: 1, index },
          { time: claim.end, opens: 0, index },
        ],
      )
      .sort(
        (a: IEvent, b: IEvent): number =>
          a.time - b.time || a.opens - b.opens || a.index - b.index,
      );
    let open: number[] = [];
    for (const event of events) {
      // An empty window (`end` equal to `start`) closes before it opens.
      open = open.filter((index: number): boolean => index !== event.index);
      if (event.opens === 0) continue;
      open.push(event.index);
      const conflicts: IAutoMovieMotionSlot.IClaim[] = open.map(
        (index: number): IAutoMovieMotionSlot.IClaim => claims[index]!,
      );
      if (open.length > capacity)
        return { success: false, type: "capacity", conflicts };
      const weight: number = conflicts.reduce(
        (sum: number, claim: IAutoMovieMotionSlot.IClaim): number =>
          sum + (claim.weight ?? 0),
        0,
      );
      if (weight > load) return { success: false, type: "load", conflicts };
    }
    return null;
  };
}
