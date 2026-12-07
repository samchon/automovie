import type {
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
} from "@automovie/interface";

/**
 * The body's original entry order, used unchanged by strict first-minimum
 * selection.
 */
export type IRegions = readonly (readonly [
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces.IFrame,
])[];
