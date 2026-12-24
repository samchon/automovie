import type {
  IAutoMovieExportAdmission,
  IAutoMovieExportError,
  IAutoMovieExportModel,
  IAutoMovieExportReport,
  IAutoMovieGarmentLayer,
  IAutoMovieResult,
} from "@automovie/interface";

import { admitExport } from "./admitExport";
import { garmentSource } from "./garmentSource";

/** Admit one second of an outfit by the request's own model and revision. */
export function garmentExport(
  request: IAutoMovieExportModel,
  layers: readonly IAutoMovieGarmentLayer[],
  t: number,
): IAutoMovieResult<IAutoMovieExportAdmission, IAutoMovieExportError, IAutoMovieExportReport> {
  return admitExport({ request, source: garmentSource(request, layers, t) });
}
