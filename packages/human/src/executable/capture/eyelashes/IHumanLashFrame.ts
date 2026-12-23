import type { IAutoMovieHumanAppearance } from "@automovie/interface";

import type { IHumanCaptureAction } from "../IHumanCaptureAction";
import type { IHumanCaptureBodyView } from "../IHumanCaptureBodyView";

/** One immutable lash comparison cell on the shared head. */
export interface IHumanLashFrame {
  readonly name: string;

  /** Authored lashes, or none for the bare lids. */
  readonly lashPair?: IAutoMovieHumanAppearance["lashPair"];

  readonly representation: "card" | "ribbon" | "tube";
  readonly action: IHumanCaptureAction;
  readonly view: IHumanCaptureBodyView;

  /** The eye the camera aims at, or the midpoint of both. */
  readonly aim: "both" | "left" | "right";

  /**
   * Camera distance in metres, framed from the head overview distance.
   *
   * @exclusiveMinimum 0
   */
  readonly distance: number;
}
