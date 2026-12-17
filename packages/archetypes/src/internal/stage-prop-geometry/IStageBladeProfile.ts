import type { StageBladeConstructionSpan } from "./StageBladeConstructionSpan";

/** What tells one padded blade silhouette from another. */
export interface IStageBladeProfile {
  /** Length of the grip, as a share of the display length. */
  grip: number;

  /** Radius of the shaft, as a share of the display length. */
  shaft: number;

  /** Radius of the end cap, as a share of the display length. */
  cap: number;

  /**
   * Radius of a round guard or half the span of a crossguard, as a share of the
   * display length.
   */
  guard: number;

  /** Colour of the shaft. */
  color: string;

  /** How the handle is held. */
  hold: "power" | "two-hand";

  /** The striking part of a silhouette that cuts. */
  edge?: StageBladeConstructionSpan;
}
