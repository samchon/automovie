import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionPlayback,
} from "@automovie/interface";

import type { IRigidCarrierHold } from "./IRigidCarrierHold";
import type { IRigidCarrierRead } from "./IRigidCarrierRead";

export interface IRigidCarrierAdapted {
  /** Root reader installed on the prop when the adapter admitted it. */
  readonly motion: IAutoMovieMotionHumanProp["motion"];

  /** Socket reader installed on the prop at the same admission. */
  readonly point: IAutoMovieMotionHumanProp["point"];

  /** Borrowed stationary intervals belonging to the admitted reader pair. */
  readonly holds: readonly IRigidCarrierHold[];

  /** Optional same-time playback valid while both prop readers still match. */
  readonly playback?: IAutoMovieMotionPlayback<IRigidCarrierRead>;
}
