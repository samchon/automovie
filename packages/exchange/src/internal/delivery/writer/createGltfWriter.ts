import type {
  IAutoMovieExportAdmission,
  IAutoMovieExportError,
  IAutoMovieExportPrepared,
  IAutoMovieExportReport,
  IAutoMovieExportRequest,
  IAutoMovieExportSignal,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieExport } from "../../../export";
import { admitExport } from "../admission/admitExport";

/** Write a module's `exportSource` by its `exportRequest` in one glTF container. */
export function createGltfWriter(
  format: IAutoMovieExportRequest["target"]["format"],
): AutoMovieExport.IWriter {
  return {
    format,
    suffixes: [`.${format}`],
    admit: (
      module: AutoMovieExport.IModule,
      options: AutoMovieExport.IWriterOptions,
    ): IAutoMovieResult<AutoMovieExport.IWriterAdmission, IAutoMovieExportError, object | null> => {
      const { exportRequest: authored, exportSource: source }: AutoMovieExport.IModule = module;
      if (authored === undefined || source === undefined)
        throw new Error("The module must provide a typed exportRequest.");
      const maximumBytes: number = Math.min(
        options.maximumBytes ?? Number.MAX_SAFE_INTEGER,
        authored.limits.outputBytes,
      );
      const admitted: IAutoMovieResult<IAutoMovieExportAdmission, IAutoMovieExportError, IAutoMovieExportReport> =
        admitExport({
          source,
          request: {
            ...authored,
            target: { ...authored.target, format },
            limits: { ...authored.limits, outputBytes: maximumBytes },
            allow: options.strict ? [] : authored.allow,
          },
        });
      if (!admitted.success) return admitted;
      const admission: IAutoMovieExportAdmission = admitted.value;
      return {
        success: true,
        value: {
          dispose: (): void => admission.dispose(),
          prepare: async (
            signal?: IAutoMovieExportSignal,
          ): Promise<IAutoMovieResult<AutoMovieExport.IWriterPrepared, IAutoMovieExportError, object | null>> => {
            const prepared: IAutoMovieResult<IAutoMovieExportPrepared, IAutoMovieExportError, IAutoMovieExportReport> =
              await admission.prepare(module.resolveExportResource, signal);
            if (!prepared.success) return prepared;
            const plan: IAutoMovieExportPrepared = prepared.value;
            return {
              success: true,
              value: {
                report: plan.report,
                bytes: plan.bytes,
                maximumBytes,
                write: (): ReturnType<IAutoMovieExportPrepared["write"]> => plan.write(),
                dispose: (): void => plan.dispose(),
              },
            };
          },
        },
      };
    },
  };
}
