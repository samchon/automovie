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

/**
 * Write a module's `exportSource` by its `exportRequest` in one glTF container.
 *
 * Every step hands on what the file is written without. A strict delivery refuses at the
 * first step that has such a finding, and releases what it held.
 */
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
      if (options.strict && admitted.warnings?.length) {
        admission.dispose();
        return { success: false, errors: admitted.warnings, value: admission.report };
      }
      return {
        ...(admitted.warnings?.length ? { warnings: admitted.warnings } : {}),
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
            if (options.strict && prepared.warnings?.length) {
              plan.dispose();
              return { success: false, errors: prepared.warnings, value: plan.report };
            }
            return {
              ...(prepared.warnings?.length ? { warnings: prepared.warnings } : {}),
              success: true,
              value: {
                report: plan.report,
                bytes: plan.bytes,
                maximumBytes,
                write: (): ReturnType<IAutoMovieExportPrepared["write"]> => {
                  const delivery: ReturnType<IAutoMovieExportPrepared["write"]> = plan.write();
                  return options.strict && delivery.success && delivery.warnings?.length
                    ? { success: false, errors: delivery.warnings, value: plan.report }
                    : delivery;
                },
                dispose: (): void => plan.dispose(),
              },
            };
          },
        },
      };
    },
  };
}
