import type { IAutoMovieExportModel } from "@automovie/interface";

import * as exportRequestModule from "./exportRequest";

/** Authorize exactly one excluded track on this delivery. */
export const exportRequest: IAutoMovieExportModel = {
  ...exportRequestModule.exportRequest,
  allow: [{ feature: "audio", loss: "unsupported", source: ["track", "dialogue"] }],
};
