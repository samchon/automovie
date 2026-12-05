/*
 * Lateral dressage figures: the body heading turned away from the travel
 * heading on one trajectory leg, entered from and recovered to straight travel.
 *
 * The figures follow the USEF Dressage Rules DR111 and DR112 (2023,
 * https://www.usdf.org/EduDocs/Training/2023%20Work%20on%20Two%20Tracks,%20Lateral%20Movements.pdf),
 * which follow the FEI's. In shoulder-in the inside hind steps in the track of
 * the outside fore while the inside fore crosses in front of the outside fore.
 * In leg-yielding and half-pass the legs on the side away from the movement
 * cross in front of the others; leg-yielding along the wall is ridden at about
 * 35 degrees to the direction of movement, and the half-pass keeps the body
 * nearly parallel to the long side while it travels the diagonal. In the
 * pirouette the forehand moves round the haunches on a circle whose radius is
 * the horse's length, the inside hind foot forming the pivot and the outside
 * hind moving round it.
 *
 * The trunk is one rigid body, so the bend and the poll flexion that tell
 * leg-yielding from half-pass are not represented; both are the same heading
 * offset with crossing legs. Shoulder-in's 30 degrees in DR111 includes the
 * bend; a rigid trunk puts its inside hind in its outside fore's track at the
 * angle the two stance centres set, which is used instead.
 */
/**
 * The largest heading offset admitted for leg-yielding and half-pass: the
 * "about 35 degrees" of DR111.2.b, the largest angle the lateral movements
 * prescribe.
 */
export const EQUINE_LATERAL_MAXIMUM: number = 35;
