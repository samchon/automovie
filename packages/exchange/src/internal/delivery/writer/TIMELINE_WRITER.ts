import type {
  IAutoMovieExportError,
  IAutoMovieExportTimeline,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieExport } from "../../../export";
import { writeExportTimeline } from "../timeline/writeExportTimeline";

/**
 * Write a module's `exportTimeline` as one OpenTimelineIO file.
 *
 * The report names the file, its bytes and every loss. A strict delivery refuses a cut
 * with any loss or finding, since the module grants none of them.
 */
export const TIMELINE_WRITER: AutoMovieExport.IWriter = {
  format: "otio",
  suffixes: [".otio"],
  admit: (
    { exportTimeline }: AutoMovieExport.IModule,
    { strict }: AutoMovieExport.IWriterOptions,
  ): IAutoMovieResult<AutoMovieExport.IWriterAdmission, IAutoMovieExportError, object | null> => {
    if (exportTimeline === undefined)
      throw new Error("The module must export exportTimeline.");
    const written: IAutoMovieResult<IAutoMovieExportTimeline.IDelivery, IAutoMovieExportError, null> =
      writeExportTimeline(exportTimeline);
    if (!written.success) return written;
    const { file, losses }: IAutoMovieExportTimeline.IDelivery = written.value;
    const report: object = {
      file: { name: file.name, bytes: file.bytes.length },
      losses,
    };
    const warnings: readonly IAutoMovieExportError[] = written.warnings ?? [];
    if (strict && losses.length + warnings.length !== 0)
      return {
        success: false,
        errors: [
          ...warnings,
          ...losses.map(
            (
              { kind, path, reason }: IAutoMovieExportTimeline.ILoss,
            ): IAutoMovieExportError => ({
              domain: "export",
              kind: "loss",
              severity: "error",
              path,
              value: kind,
              expected: "A cut the file format carries whole.",
              reason,
              fix: "Change the cut at this path, or permit losses for this delivery.",
            }),
          ),
        ],
        value: report,
      };
    return {
      ...(warnings.length === 0 ? {} : { warnings: [...warnings] }),
      success: true,
      value: {
        dispose: (): void => {},
        prepare: async (): Promise<IAutoMovieResult<AutoMovieExport.IWriterPrepared, IAutoMovieExportError, object | null>> => ({
          success: true,
          value: {
            report,
            bytes: file.bytes.length,
            write: (): IAutoMovieResult<AutoMovieExport.IWriterDelivery, IAutoMovieExportError, object | null> => ({
              success: true,
              value: { files: [file] },
            }),
            dispose: (): void => {},
          },
        }),
      },
    };
  },
};
