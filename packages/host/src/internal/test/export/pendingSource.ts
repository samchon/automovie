import type { IAutoMovieExportRequest, IAutoMovieExportSource } from "@automovie/interface";
import { channel } from "node:diagnostics_channel";

import * as exportSourceModule from "./exportSource";

/** Defer an external image load until after pinning a generation. */
export const exportSource: IAutoMovieExportSource = {
  acquire(request: IAutoMovieExportRequest): IAutoMovieExportSource.IGeneration | null {
    const generation: IAutoMovieExportSource.IGeneration | null = exportSourceModule.exportSource.acquire(request);
    if (!generation) return null;
    const model: IAutoMovieExportSource.IGeneration["models"][number] = generation.models[0]!;
    model.materials.push({
      id: "paint", name: null, baseColor: { r: 1, g: 1, b: 1, a: null, hex: null },
      metallic: 0, roughness: 1, emissive: null, opacity: 1, baseColorTexture: "checker",
    });
    model.parts[0]!.material = "paint";
    model.parts[0]!.geometry = {
      type: "mesh",
      mesh: {
        positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null,
        uvs: [0, 0, 1, 0, 0, 1], indices: [0, 1, 2], skin: null,
      },
    };
    return {
      ...generation,
      resources: [{
        id: "checker", mimeType: "image/png", bytes: 86, distributable: true,
        digest: "sha256:a9bebe8d08ba64944c16dfe533d4ea61d22e7f92f4d509a1f718dc8fca08aab4",
        texture: { row: "first", premultiplied: false },
      }],
      release(): void {
        generation.release();
        channel("automovie.test.export.pending").publish("release");
      },
    };
  },
};
