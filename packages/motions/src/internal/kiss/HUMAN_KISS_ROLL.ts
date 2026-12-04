import { AutoMovieEngineDefaultHumanoidRom } from "@automovie/engine";

/**
 * The most the body leans to a side, degrees: with both feet planted a side
 * lean from the hips turns one hip into adduction and the other into
 * abduction by the lean, so it is the lesser of the hip's adduction and
 * abduction ranges (`AutoMovieEngineDefaultHumanoidRom`, the upper leg's
 * abduction). Read by the head rest and the embrace from behind.
 */
export const HUMAN_KISS_ROLL: number = Math.min(
  -(AutoMovieEngineDefaultHumanoidRom.leftUpperLeg?.abduction?.min ?? 0),
  AutoMovieEngineDefaultHumanoidRom.leftUpperLeg?.abduction?.max ?? 0,
);
