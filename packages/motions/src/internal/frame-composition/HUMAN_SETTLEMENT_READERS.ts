import type { IHumanFramePerson } from "./IHumanFramePerson";

/**
 * Associate each temporary readiness callback with its own placement.
 * The weak key leaves no reference to the performance after settlement.
 */
export const HUMAN_SETTLEMENT_READERS: WeakMap<
  NonNullable<IHumanFramePerson["ready"]>,
  {
    person: IHumanFramePerson;
    selector: NonNullable<IHumanFramePerson["entered"]>;
    ensure: (index: number) => void;
  }
> = new WeakMap();
