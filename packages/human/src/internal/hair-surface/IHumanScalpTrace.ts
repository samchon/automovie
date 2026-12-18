import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Read the cranial skin along one ray of the fan.
 *
 * @param azimuth Radians from anterior +X toward anatomical right +Z.
 * @param polar Angle of the ray from +Y, radians.
 * @returns Figure-space contact, or null where the ray meets no head wall.
 */
export type IHumanScalpTrace = (azimuth: number, polar: number) => AutoMovieVector3Tuple | null;
