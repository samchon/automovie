/**
 * What decides one body's waking.
 */
export interface IPhysicalWakeBody {
  /** Whether the tracker leaves it to the solver. */
  passive: (step: number, t: number) => boolean;

  /** Whether an authored impulse strikes it, by output step. */
  struck: readonly boolean[];

  /** Return it to the solver. */
  rouse: () => void;
}
