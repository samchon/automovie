import type { IPhysicalSettlingBox } from "./IPhysicalSettlingBox";

/**
 * What decides one body's settling.
 */
export interface IPhysicalSettleBody {
  /** Whether the tracker leaves it to the solver. */
  passive: (step: number, t: number) => boolean;

  /** Whether none of its points moves, given the scene's boxes. */
  quiet: (scene: readonly (IPhysicalSettlingBox | undefined)[]) => boolean;
}
