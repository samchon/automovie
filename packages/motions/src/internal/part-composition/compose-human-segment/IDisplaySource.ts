import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import type { prepareHumanCarry } from "../../human-contact-windows/prepareHumanCarry";
import type { IEvaluationSource } from "./IEvaluationSource";
import type { IPerson } from "./IPerson";
import type { IPlacedOverlay } from "./IPlacedOverlay";
import type { ISegment } from "./ISegment";

/**
 * The person and action facts every display body of an action shares, fixed
 * when the action is placed.
 */
export interface IDisplaySource {
  /** The person, read only while a display body is prepared. */
  person: IPerson;

  /** The action, its tracks, transition and anchors aside. */
  segment: ISegment;

  /** The facts its evaluations read. */
  source: IEvaluationSource;

  /** The layers' placed parts. */
  layers: readonly IAutoMovieMotionHumanPreparedPart[];

  /** The overlays its span meets, placed. */
  overlays: readonly IPlacedOverlay[];

  /** The holds riding it. */
  borne: ReturnType<typeof prepareHumanCarry>;

  /** The launching hands' inherited joints before any track writes them. */
  beneath: IAutoMovieMotionHumanPosture | undefined;

  /** Whether no overlay, hold or stop lies on it. */
  unladen: boolean;
}
