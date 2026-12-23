import type { IAutoMovieSceneEnvironment } from "@automovie/interface";

import type { ExportFieldRules } from "./ExportFieldRules";

/** Losses of a scene's environment. Intensity and turn belong to its image. */
export const ENVIRONMENT_FIELDS: ExportFieldRules<IAutoMovieSceneEnvironment> = {
  image: {
    feature: "environment",
    reason: "Environment illumination and background are renderer settings.",
    path: [],
    neutral: (): boolean => false,
  },
  background: {
    feature: "environment",
    reason: "Environment illumination and background are renderer settings.",
    path: [],
    neutral: (): boolean => false,
  },
  intensity: null,
  rotationDeg: null,
  shadows: {
    feature: "shadow",
    reason: "Shadow maps belong to the source renderer.",
    path: ["shadows"],
    neutral: ({ enabled }: IAutoMovieSceneEnvironment["shadows"]): boolean =>
      !enabled,
  },
  exposure: {
    feature: "exposure",
    reason: "Exposure is a display setting.",
    path: ["exposure"],
    neutral: (value: number): boolean => value === 1,
  },
  toneMapping: {
    feature: "tone-mapping",
    reason: "Tone mapping is a display setting.",
    path: ["toneMapping"],
    neutral: (value: IAutoMovieSceneEnvironment["toneMapping"]): boolean =>
      value === "none",
  },
};
