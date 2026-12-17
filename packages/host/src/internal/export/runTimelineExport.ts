import type {
  IAutoMovieExportError,
  IAutoMovieExportFile,
  IAutoMovieExportTimeline,
} from "@automovie/interface";

import type { IExportCommandOptions } from "./IExportCommandOptions";
import type { IExportCommandOutput } from "./IExportCommandOutput";
import { checkExportInterruption } from "./checkExportInterruption";
import { publishExport } from "./publishExport";

/**
 * Preview or publish a module's cut as one OpenTimelineIO file.
 *
 * The report names the file, its bytes and every loss. A strict run refuses a
 * cut with any loss, since the module grants none of them.
 */
export async function runTimelineExport(
  root: string,
  options: IExportCommandOptions,
  write: typeof import("@automovie/exchange").AutoMovieExport.timeline,
  timeline: IAutoMovieExportTimeline,
  signal: AbortSignal,
): Promise<IExportCommandOutput> {
  if (options.format !== undefined)
    throw new Error("Drop --format. An exportTimeline module writes one .otio file.");
  const written: ReturnType<typeof write> = write(timeline);
  if (!written.success) return { exitCode: 1, line: JSON.stringify(written) };
  const { file, losses }: IAutoMovieExportTimeline.IDelivery = written.value;
  const report: object = {
    file: { name: file.name, bytes: file.bytes.length },
    losses,
  };
  if (options.strict && losses.length !== 0)
    return {
      exitCode: 1,
      line: JSON.stringify({
        success: false,
        errors: losses.map(
          ({ kind, path, reason }: IAutoMovieExportTimeline.ILoss): IAutoMovieExportError => ({
            domain: "export",
            kind: "loss",
            severity: "error",
            path,
            value: kind,
            expected: "A cut the file format carries whole.",
            reason,
            fix: "Change the cut at this path, or drop --strict to accept the loss.",
          }),
        ),
        value: report,
      }),
    };
  const line: string = JSON.stringify(report);
  if (options.out === undefined) return { exitCode: 0, line };
  const files: IAutoMovieExportFile[] = [file];
  if (options.report !== undefined)
    files.push({
      name: options.report,
      mimeType: "application/json",
      bytes: new TextEncoder().encode(line),
    });
  if (
    options.maximum !== undefined &&
    files.reduce(
      (sum: number, { bytes }: IAutoMovieExportFile): number => sum + bytes.length,
      0,
    ) > options.maximum
  )
    throw new Error("The timeline and requested audit report exceed the delivery limit.");
  await checkExportInterruption(signal);
  await publishExport(root, options.out, files, signal);
  return { exitCode: 0, line };
}
