import type { IAutoMovieHumanAppearance } from "@automovie/interface";

import type { IHumanCaptureAction } from "../IHumanCaptureAction";
import type { IHumanCaptureBodyView } from "../IHumanCaptureBodyView";

/** One immutable comparison cell on the shared neutral head. */
export interface IHumanHairFrame {
  readonly name: string;
  readonly appearance?: Pick<IAutoMovieHumanAppearance, "hair" | "browPair">;
  readonly representation: "direct" | "cards";
  readonly action: IHumanCaptureAction;
  readonly view: IHumanCaptureBodyView;
  /** Isolate a diffuse reference in the identical scene lighting. */
  readonly grayCard?: boolean;
  /** Thin and widen the hair for the camera distance. Default false. */
  readonly thinned?: boolean;
  /**
   * Camera distance in metres.
   *
   * @exclusiveMinimum 0
   */
  readonly distance: number;
}
