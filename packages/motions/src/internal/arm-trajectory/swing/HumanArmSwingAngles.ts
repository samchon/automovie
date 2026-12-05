import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * Extra abduction in degrees, indexed by swinging side.
 */
export type HumanArmSwingAngles = Readonly<Record<AutoMovieHumanSide, number>>;
