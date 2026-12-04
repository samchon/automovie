/*
 * A moving car's front as a struck or diving pedestrian meets it, read in the
 * car's own frame (its front toward `+Z`, `+Y` up): the leading face, the top
 * of its leading edge, the bumper's lower face, the half width and the bonnet's
 * length and the roof's height, and the car's trajectory read off the prop's frame
 * at a film second.
 *
 * The front is the collider that reaches furthest forward together with every
 * collider whose front lies within `BAND` of it: the leading edge is the
 * highest top among them, the bumper the lowest bottom, the width the widest. A
 * named affordance, when the scene gives one, places the leading edge instead.
 */
/**
 * Colliders whose front lies this far behind the foremost one still form the
 * front face, metres (provisional: a bumper's depth).
 */
export const VEHICLE_FRONT_BAND: number = 0.15;
