import type { IHumanFramePerson } from "./IHumanFramePerson";

/**
 * Only the current settlement pass may consume a known action index.
 * Release the binding on both successful and interrupted preparation.
 */
export const HUMAN_SETTLEMENT_READERS: WeakMap<
  IHumanFramePerson,
  {
    ready: NonNullable<IHumanFramePerson["ready"]>;
    selector: NonNullable<IHumanFramePerson["entered"]>;
    ensure: (index: number) => void;
  }
> = new WeakMap();
