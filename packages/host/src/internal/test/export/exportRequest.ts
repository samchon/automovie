import type { IAutoMovieExportModel } from "@automovie/interface";

/** An untextured box with exactly representable half-dimensions. */
export const exportRequest: IAutoMovieExportModel = {
  type: "model",
  model: "box",
  revision: "box-v1",
  evaluation: { type: "rest" },
  target: { format: "glb", recipient: "glTF 2.0", extensions: [], influences: 4 },
  limits: { captureBytes: 1024, outputBytes: 65536, samples: 32 },
  required: ["geometry"],
  budgets: [],
  allow: [],
};
