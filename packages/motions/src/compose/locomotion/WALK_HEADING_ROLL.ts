/*
 * How far a walk's footprint may turn, from the foot's own last footprint and
 * from the line to its hip, so the walk takes a turn the way the legs can
 * (`walkSteps`).
 *
 * A body that sets off toward a way behind it turns about over its first
 * footfalls: each foot turns at most `STEP` of the turn's amplitude from its
 * own last footprint, the yaw a foot turns in one swing of a standing turn, so
 * a turn about takes some three steps instead of one swing through the whole
 * turn. And a footprint turns no further from the line to its hip than keeps
 * that line within `ROLL` of the foot's side when the foot lifts, so the
 * ankle's inversion and eversion hold the stance.
 */

/*
 * The furthest a planted leg's line leans to the side of its foot, degrees:
 * 5° inside the ankle's 25° of inversion and eversion (AutoMovieEngineDefaultHumanoidRom),
 * provisional room for the pelvis's drop and list.
 */
export const WALK_HEADING_ROLL: number = 20;
