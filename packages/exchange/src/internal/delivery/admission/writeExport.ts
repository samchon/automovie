import type {
  IAutoMovieExportAdmission,
  IAutoMovieExportDelivery,
  IAutoMovieExportError,
  IAutoMovieExportPrepared,
  IAutoMovieExportReport,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieExport } from "../../../export";
import { admitExport } from "./admitExport";

/** Admit, prepare and write in one call, with the findings of every step. */
export async function writeExport(
  { resolve, signal, ...props }: AutoMovieExport.IWriteProps,
): Promise<IAutoMovieResult<IAutoMovieExportDelivery, IAutoMovieExportError, IAutoMovieExportReport>> {
  const admitted: IAutoMovieResult<IAutoMovieExportAdmission, IAutoMovieExportError, IAutoMovieExportReport> =
    admitExport(props);
  if (!admitted.success) return admitted;
  const prepared: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> =
    await admitted.value.prepare(resolve, signal);
  if (!prepared.success)
    return { ...prepared, warnings: [...(admitted.warnings ?? []), ...(prepared.warnings ?? [])] };
  const written: ReturnType<IAutoMovieExportPrepared["write"]> = prepared.value.write();
  return {
    ...written,
    warnings: [admitted, prepared, written].flatMap(
      ({ warnings }): readonly IAutoMovieExportError[] => warnings ?? [],
    ),
  };
}
