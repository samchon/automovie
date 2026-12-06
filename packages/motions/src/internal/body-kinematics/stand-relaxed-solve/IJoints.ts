import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * Clinical angles by bone, degrees.
 */
export type IJoints = Partial<
  Record<AutoMovieHumanoidBone, readonly [number, number, number]>
>;
