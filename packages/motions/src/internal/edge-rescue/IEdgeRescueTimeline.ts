import type { IEdgeRescueScene } from "./IEdgeRescueScene";

/** The placed grip and ledge at the authored release time. */
export interface IEdgeRescueTimeline extends Pick<
  IEdgeRescueScene,
  "lip" | "reach" | "out" | "along" | "holds" | "grip"
> {
  /**
   * Release time after the staged hang, seconds.
   */
  hold: number;
}
