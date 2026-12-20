import type { IAutoMovieMotionPlayback } from "@automovie/interface";

import type { IRigidCarrierHold } from "./IRigidCarrierHold";
import type { IRigidCarrierRead } from "./IRigidCarrierRead";
import type { RigidCarrierMotion } from "./RigidCarrierMotion";
import type { RigidCarrierPoint } from "./RigidCarrierPoint";

export interface IRigidCarrierSample {
  /** Exact root reader that owns these stationary intervals and playback. */
  readonly motion: RigidCarrierMotion;

  /** Source model whose object identity admits the adapter. */
  readonly model: object;

  /** Source socket reader whose identity must match the adapter input. */
  readonly point: RigidCarrierPoint;

  /** Copied stationary interval records on the source's film clock. */
  readonly holds: readonly IRigidCarrierHold[];

  /** Optional paired root and socket playback on the source's film clock. */
  readonly playback?: IAutoMovieMotionPlayback<IRigidCarrierRead>;
}
