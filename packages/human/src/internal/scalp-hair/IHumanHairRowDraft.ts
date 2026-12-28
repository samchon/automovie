import type { IHumanHairLockCard } from "./IHumanHairLockCard";

/** A strip whose rows are still being chosen, with those at its two ends. */
export interface IHumanHairRowDraft extends Pick<IHumanHairLockCard, "along" | "columns" | "rails"> {
  readonly rows: number[];

  /** Weight of its error among all strips. */
  readonly weight: number;
}
