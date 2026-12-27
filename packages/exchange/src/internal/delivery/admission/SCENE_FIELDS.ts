import type {
  IAutoMovieMedium,
  IAutoMovieSceneDisplay,
} from "@automovie/interface";

import type { ExportFieldRules } from "./ExportFieldRules";

/**
 * Losses of a staged scene.
 *
 * `space` tells motion where an actor may stand. It shows nothing, and the clips
 * already follow it. `ENVIRONMENT_FIELDS` reports the environment.
 */
export const SCENE_FIELDS: ExportFieldRules<IAutoMovieSceneDisplay> = {
  id: null,
  name: null,
  nodes: null,
  cameras: null,
  lights: null,
  space: null,
  fog: {
    feature: "fog",
    reason: "No portable volume law.",
    path: ["fog"],
    neutral: (): boolean => false,
  },
  media: {
    feature: "medium",
    reason: "No portable volume law.",
    path: ["media"],
    neutral: (media: readonly IAutoMovieMedium[]): boolean => media.length === 0,
  },
  environment: null,
};
