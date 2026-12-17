import type { IAutoMovieExportModel } from "@automovie/interface";

import { exportRequest as base } from "./exportRequest";

/** Authorize exactly one excluded track on this delivery. */
export const exportRequest: IAutoMovieExportModel = {
  ...base,
  allow: [{ feature: "audio", loss: "unsupported", source: ["track", "dialogue"] }],
};
