/*
 * A foot kept within the ankle's dorsal range for its contact state. A foot
 * bearing any of the body's weight dorsiflexes as far as the loaded limit, one
 * bearing nothing only to the passive one (`AutoMovieEngineAnkleDorsiflexion`; the binary
 * limit of `walkLeg.dorsal`, as the range audit reads it). A law that carries a
 * foot at a placement of its own (held flat, or turned as it was set down)
 * would ask the ankle past that limit whenever the shank leans over it, so the
 * placement's heel is raised about the toes' joint (about the ball, for a
 * support held under it) as the forefoot rocker raises a walking foot's, read
 * in closed form from the shank's lean (`prepareWalkLegLean`): the forefoot
 * stays where the law put it, so a foot on the floor rises onto its ball rather
 * than driving its toes into the floor; a foot in the air turns toes down about
 * its ankle, a pointed foot left pointed. A planted foot bears from its landing
 * to its lift (`load`), the contact state the limit is read by.
 */
/**
 * How many times the heel's rise is corrected for the lean it changes; the
 * lean moves by a fraction of the rise, so the residual shrinks
 * geometrically.
 */
export const HUMAN_FOOT_RELAX_PASSES: number = 3;
