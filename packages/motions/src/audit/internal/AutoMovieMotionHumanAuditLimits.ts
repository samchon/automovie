import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type { IAutoMovieMotionHumanAudit } from "@automovie/interface";

/*
 * The audit's default limits, metres unless stated, read from the film's
 * tolerances (`AutoMovieEngineFilmTolerance`): 10 mm of self-penetration (the
 * skin's give where a hand rests on the body, `SELF`), 10 mm below the floor
 * and 10 mm of a planted foot's lift (the same give: a camera reads a sole sunk
 * or raised by less as standing on the floor), 5 mm of slip (`SLIP`: a sliding
 * planted foot is what an eye catches), a 5 mm jump (`JUMP`), a 50 mm
 * out-and-back, 30 m/s (above any human joint speed: a pitcher's hand peaks
 * near 40 m/s only at ball release, a punch's fist near 10 m/s) and no
 * departure of the extrapolated centre of mass from the feet. The floor and
 * lift bounds are the audit's alone: the simulated stance unseats a foot by the
 * engine's own `AutoMovieEnginePhysicalStanceBalance.LIFT`.
 *
 * A leaf of its own, importing no check, so a law that keeps a motion within
 * one of these bounds (the lowering's soft reach) reads it without loading the
 * audit's checks and the posture modules they import.
 */
export const AutoMovieMotionHumanAuditLimits: Readonly<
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
