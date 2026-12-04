import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type { IAutoMovieMotionHumanAudit } from "@automovie/interface";

/** Default film bounds for the human audit.
 *
 * Floor and lift use the camera's soft contact tolerance. Keep these limits
 * independent of the audit readers so authoring laws can load them alone.
 */
export const HUMAN_MOTION_AUDIT_LIMITS: Readonly<
  Record<IAutoMovieMotionHumanAudit.Check, number>
> = {
  tangle: AutoMovieEngineFilmTolerance.SELF,
  floor: AutoMovieEngineFilmTolerance.SELF,
  slip: AutoMovieEngineFilmTolerance.SLIP,
  lift: AutoMovieEngineFilmTolerance.SELF,
  jump: AutoMovieEngineFilmTolerance.JUMP,
  reversal: 0.05,
  speed: 30,
  balance: 0,
};
