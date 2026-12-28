import type { IAutoMovieExportSource } from "@automovie/interface";

import type { ITrackValue } from "./ITrackValue";

/** The values of each property that a glTF animation can write. */
export const TRACK_VALUES: Readonly<Record<IAutoMovieExportSource.IChannel["path"], ITrackValue>> = {
  translation: { components: 3, positive: false },
  rotation: { components: 4, positive: false },
  scale: { components: 3, positive: true },
  weights: { components: null, positive: false },
  yfov: { components: 1, positive: true },
  color: { components: 3, positive: false },
  intensity: { components: 1, positive: false },
  range: { components: 1, positive: true },
  coneAngle: { components: 1, positive: true },
};
