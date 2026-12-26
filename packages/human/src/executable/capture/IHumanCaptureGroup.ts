import type { IHumanCaptureAction } from "./IHumanCaptureAction";
import type { IHumanCaptureRegion } from "./IHumanCaptureRegion";

/** Pictures that show the same parts of a body from the same views in each of some actions. */
export interface IHumanCaptureGroup {
  readonly actions: readonly IHumanCaptureAction[];

  /**
   * The parts to show: `body` for the whole figure at one scale in every pose, `figure`
   * for it as large as a level view lets it be, `mouth`, `tongue`, the name of a region
   * of `HUMAN_CAPTURE_REGIONS` or a region of its own.
   */
  readonly of: readonly (string | IHumanCaptureRegion)[];

  /** The names of the views. Absent, those of each region, and `HUMAN_CAPTURE_AROUND` for the others. */
  readonly from?: readonly string[];

  /** Hold each camera through all of the actions, which follow each other in time. */
  readonly clip?: boolean;
}
