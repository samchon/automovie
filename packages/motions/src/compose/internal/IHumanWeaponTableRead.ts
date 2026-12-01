import type { IAutoMovieMotionHumanResolveHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

/*
 * A striking limb's free trajectory read on the contact scan's own knots: the
 * capsule ends at `from + k * STEP`, each knot fitted as the figure is fitted
 * at that second.
 *
 * The contact resolution must meet the limb the figure shows, so every knot is
 * the trajectory's own fit, solved as the displayed posture solves it. Knots
 * continued from their predecessor's swivel (`IAutoMovieSwivelNear`, a
 * refinement in place of a search) were tried for speed and left the displayed
 * fit: on the large man's rear round kick at the average man's flank the
 * continued knee drifted 6 cm above the shown one, and the continued shin met
 * the partner's guard elbow 33 ms before contact where the shown shin passed it
 * 4 cm clear (`signature_kick_m_large`); solving each knot as the figure does
 * was no slower there (4.7 s against 5.4 s for the scene). The table therefore
 * holds no seed, so a knot's ends are a function of the trajectory alone, whoever
 * reads them and in what order; a second off the knots or before the first is
 * fitted itself.
 */

/*
 * A trajectory's capsule ends at a second, its limb fits continued where `near`
 * names them, with the seeds they were chosen at.
 */
export type IHumanWeaponTableRead = (
  seconds: number,
  near?: IAutoMovieMotionHumanResolveHumanPosture.INear,
) => IRead2;

type IRead2 = {
  ends: readonly IAutoMovieVector3[];
  seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"];
};
