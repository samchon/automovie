import type {
  IAutoMovieExportError,
  IAutoMovieExportModel,
  IAutoMovieExportRequest,
  IAutoMovieExportSource,
  IAutoMovieGarmentLayer,
} from "@automovie/interface";

import { garmentSurfaces } from "../surface/garmentSurfaces";
import { surfaceSource } from "../surface/surfaceSource";
import { exportError } from "./exportError";

/**
 * Bind one second of a recorded outfit, whose layers are surfaces like any other. A
 * finish of another material is used as it is given and told at acquisition.
 */
export function garmentSource(
  request: Pick<IAutoMovieExportModel, "model" | "revision">,
  layers: readonly IAutoMovieGarmentLayer[],
  t: number,
): IAutoMovieExportSource {
  const source: IAutoMovieExportSource = surfaceSource({
    model: request.model,
    revision: request.revision,
    surfaces: garmentSurfaces(layers, [t]),
    second: t,
  });
  return {
    acquire(
      input: IAutoMovieExportRequest,
      reject?: (error: IAutoMovieExportError) => void,
    ): IAutoMovieExportSource.IGeneration | null {
      const generation: IAutoMovieExportSource.IGeneration | null = source.acquire(input, reject);
      if (generation !== null)
        for (const { history, finish } of layers)
          if (history.material !== finish.id)
            reject?.(exportError("binding", "layers", history.subject, "The material that the record names.",
              `The record names "${history.material}" and the finish belongs to "${finish.id}". The garment wears that finish.`,
              "Bind the finish of the recorded material."));
      return generation;
    },
  };
}
