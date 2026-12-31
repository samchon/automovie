import type { IAutoMovieExportRequest, IAutoMovieExportSource } from "@automovie/interface";

import * as exportSourceModule from "./exportSource";

/** Model an authored soundtrack that the selected recipient cannot represent. */
export const exportSource: IAutoMovieExportSource = {
  acquire(request: IAutoMovieExportRequest): IAutoMovieExportSource.IGeneration | null {
    const generation: IAutoMovieExportSource.IGeneration | null = exportSourceModule.exportSource.acquire(request);
    if (!generation) return null;
    return {
      ...generation,
      outcomes: [{
        feature: "audio", status: "unsupported", source: ["track", "dialogue"], destination: null,
        evidence: [{ type: "unknown", metric: null, reason: "No audio track in the target." }],
      }],
      release(): void {
        generation.release();
      },
    };
  },
};
