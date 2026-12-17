import type {
  IAutoMovieExportRequest,
  IAutoMovieExportSource,
} from "@automovie/interface";

import { exportRequest } from "./exportRequest";

/** A fresh detached subject for each matching acquisition. */
export const exportSource: IAutoMovieExportSource = {
  acquire(request: IAutoMovieExportRequest): IAutoMovieExportSource.IGeneration | null {
    if (request.revision !== exportRequest.revision) return null;
    return {
      revision: request.revision,
      basis: "right-handed-y-up",
      metersPerUnit: 1,
      captureBytes: 0,
      models: [{
        id: exportRequest.model,
        name: null,
        origin: "generated",
        skeleton: null,
        body: null,
        asset: null,
        materials: [],
        parts: [{
          id: "solid",
          name: null,
          material: null,
          attachedBone: null,
          transform: null,
          geometry: {
            type: "primitive",
            shape: { type: "box", width: 0.5, height: 0.25, depth: 1 },
          },
        }],
      }],
      scenes: [],
      production: null,
      resources: [],
      clips: [],
      outcomes: [],
      release(): void {},
    };
  },
};
