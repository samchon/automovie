import type {
  IAutoMovieExportError,
  IAutoMovieExportModel,
  IAutoMovieExportSource,
  IAutoMovieGarmentLayer,
} from "@automovie/interface";

import { garmentSurfaces } from "../surface/garmentSurfaces";
import { surfaceSource } from "../surface/surfaceSource";
import { exportError } from "./exportError";

/** Bind one second of a recorded outfit, whose layers are surfaces like any other. */
export function garmentSource(
  request: Pick<IAutoMovieExportModel, "model" | "revision">,
  layers: readonly IAutoMovieGarmentLayer[],
  t: number,
  errors: IAutoMovieExportError[] = [],
): IAutoMovieExportSource {
  for (const { history, finish } of layers)
    if (history.material !== finish.id)
      errors.push(exportError("binding", "layers", history.subject, "The material that the record names.",
        "The finish belongs to another material.", "Bind the finish of the recorded material."));
  return surfaceSource(
    {
      model: request.model,
      revision: request.revision,
      surfaces: garmentSurfaces(layers, [t]),
      second: t,
    },
    errors,
  );
}
