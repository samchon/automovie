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
   * Admit a set of claims in film seconds.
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
   * @param props The declared slots and the claims, in film seconds.
   * @returns Success, or the first refusal.
   */
  export function admit(
    props: IAutoMovieMotionSlot.IAdmit,
  ): IAutoMovieMotionSlot.IAdmission {
    const groups: IGroup[] = props.slots.map(
      (owned: IAutoMovieMotionSlot.IOwned): IGroup => ({
        owned,
        claims: [],
      }),
    );
    for (const claim of props.claims) {
      const group: IGroup | undefined = groups.find(
        (candidate: IGroup): boolean =>
          candidate.owned.entity === claim.entity &&
          candidate.owned.slot.site === claim.site,
      );
      if (group === undefined || !group.owned.slot.roles.includes(claim.role))
        return { success: false, type: "role", claim };
      group.claims.push(claim);
    }
    for (const group of groups) {
      const refusal: IAutoMovieMotionSlot.IAdmission | null = sweep(group);
      if (refusal !== null) return refusal;
    }
    return { success: true };
  }
}

interface IGroup {
  owned: IAutoMovieMotionSlot.IOwned;
  claims: IAutoMovieMotionSlot.IClaim[];
}

interface IEvent {
  seconds: number;
  /* 0 closes, 1 opens: closings sort first at one second. */
  opens: 0 | 1;
  index: number;
}

/*
 * One slot's sweep. Events sort by second, then closings before openings,
 * then claim order, so the open set at every instant is a function of the
 * input alone.
 */
function sweep(group: IGroup): IAutoMovieMotionSlot.IAdmission | null {
  const events: IEvent[] = [];
  group.claims.forEach(
    (claim: IAutoMovieMotionSlot.IClaim, index: number): void => {
      events.push({ seconds: claim.from, opens: 1, index });
      events.push({ seconds: claim.to, opens: 0, index });
    },
  );
  events.sort(
    (a: IEvent, b: IEvent): number =>
      a.seconds - b.seconds || a.opens - b.opens || a.index - b.index,
  );
  const open: number[] = [];
  for (const event of events) {
    if (event.opens === 0) {
      // An empty window (`to` equal to `from`) closes before it opens.
      const at: number = open.indexOf(event.index);
      if (at !== -1) open.splice(at, 1);
      continue;
    }
    open.push(event.index);
    const claims: IAutoMovieMotionSlot.IClaim[] = open.map(
      (index: number): IAutoMovieMotionSlot.IClaim => group.claims[index]!,
    );
    if (open.length > group.owned.slot.capacity)
      return { success: false, type: "capacity", conflicts: claims };
    const weight: number = claims.reduce(
      (sum: number, claim: IAutoMovieMotionSlot.IClaim): number =>
        sum + (claim.weight ?? 0),
      0,
    );
    if (weight > group.owned.slot.load)
      return { success: false, type: "load", conflicts: claims };
  }
  return null;
}
