import type { IAutoMovieAngleRange } from "@automovie/interface";

/**
 * The least and greatest value a joint takes between two film seconds, either of
 * which may be infinite. It holds every value taken. The range at one second is
 * the value there.
 */
export type MovementReach = (from: number, to: number) => IAutoMovieAngleRange;
