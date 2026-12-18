import type { IAutoMovieMotionHumanTravelLoad } from "@automovie/interface";

/**
 * The overground walking speeds people choose under a load: 4.75 km/h with none
 * and with a fifth of the body's mass, and 4.6 km/h with two fifths (Middleton,
 * Vickery-Howe, Dascombe, Clarke, Wheat, McClelland and Drain 2022, Int J Environ
 * Res Public Health 19:3927, Table 2, fifteen men and fifteen women).
 *
 * The study's loads were worn on the trunk. A load held in the hands is taken to
 * slow the walk alike, which no study read measures.
 */
export const LOADED_WALK_SPEEDS: IAutoMovieMotionHumanTravelLoad["speeds"] = [
  { share: 0, speed: 4.75 },
  { share: 0.2, speed: 4.75 },
  { share: 0.4, speed: 4.6 },
];
