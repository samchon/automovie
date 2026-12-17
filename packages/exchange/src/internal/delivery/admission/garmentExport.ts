import type {
  IAutoMovieExportAdmission,
  IAutoMovieExportError,
  IAutoMovieExportModel,
  IAutoMovieExportReport,
  IAutoMovieExportSource,
  IAutoMovieGarmentLayer,
  IAutoMovieResult,
} from "@automovie/interface";

import { admitExport } from "./admitExport";
import { garmentSource } from "./garmentSource";

/** Collect layer and request findings together before sampling the outfit. */
export function garmentExport(
  request: IAutoMovieExportModel,
  layers: readonly IAutoMovieGarmentLayer[],
  t: number,
): IAutoMovieResult<IAutoMovieExportAdmission, IAutoMovieExportError, IAutoMovieExportReport> {
  const errors: IAutoMovieExportError[] = [];
  const source: IAutoMovieExportSource = garmentSource(
    request,
    layers,
    t,
    errors,
  );
  return admitExport({ request, source }, errors);
}
