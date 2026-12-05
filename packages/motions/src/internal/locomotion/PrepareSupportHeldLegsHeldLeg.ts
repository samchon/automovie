import type { AutoMovieHumanSide } from "@automovie/interface";

/*
 * Companion types of prepareSupportHeldLegs.
 */

/**
 * A held leg's limb goal name: the legs are the limbs a floor lift clears.
 */
export type PrepareSupportHeldLegsHeldLeg = `${AutoMovieHumanSide}Leg`;
