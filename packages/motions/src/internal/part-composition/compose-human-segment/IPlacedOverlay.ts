import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import type { ISided } from "./ISided";
import type { Running } from "./Running";

/** An overlay's readers and entry channels from its placed action. */
export interface IPlacedOverlay {
  /** The placed overlay. */
  overlay: IAutoMovieMotionHumanSegment.IOverlay;

  /** The overlay's already placed tracks and inputs. */
  part: IAutoMovieMotionHumanPreparedPart;

  /** Whether it runs at a film second. */
  runs: Running;

  /** The hands it drives. */
  drives: ISided<boolean>;

  /** The channels whose entry it authors. */
  entered: readonly AutoMovieMotionHumanChannel[];
}
