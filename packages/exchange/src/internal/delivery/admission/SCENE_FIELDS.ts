import type { IAutoMovieSceneDisplay } from "@automovie/interface";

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
  medium: {
    feature: "medium",
    reason: "No portable volume law.",
    path: ["medium"],
    neutral: (): boolean => false,
  },
  environment: null,
};
