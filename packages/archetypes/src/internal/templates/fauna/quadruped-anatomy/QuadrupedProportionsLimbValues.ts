/*
 * The proportions a quadruped body (`AutoMovieArchetypeQuadrupedBody.IBody`)
 * states per limb and per segment: bone lengths as fractions of withers height,
 * standing directions in degrees, mass shares in percent of body mass, and the
 * neck, head and tail as fractions of withers height.
 */
/**
 * Four values down a limb, from its top bone to its digit; the record that
 * uses it states the unit.
 */
export type QuadrupedProportionsLimbValues = readonly [number, number, number, number];
