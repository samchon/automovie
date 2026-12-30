import type { AutoMovieVector2Tuple } from "@automovie/interface";

/**
 * A closed section in the nasal frame, in millimetres.
 *
 * The first coordinate is always lateral. At a fixed distance out of
 * the face the bridge is drawn in depth. At a fixed distance forward
 * the wings and septum are drawn in height.
 */
export interface IHumanNasalSection {
  readonly level: number;
  readonly profile: readonly AutoMovieVector2Tuple[];
}
