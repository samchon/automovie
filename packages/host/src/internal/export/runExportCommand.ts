import type {
  IAutoMovieExportAdmission,
  IAutoMovieExportFile,
  IAutoMovieExportModule,
  IAutoMovieExportPrepared,
  IAutoMovieExportRequest,
  IAutoMovieExportTimelineModule,
} from "@automovie/interface";

import { describeCliError } from "../command/describeCliError";
import { awaitProductionLoad } from "../production/imports/awaitProductionLoad";
import type { IExportCommandOptions } from "./IExportCommandOptions";
import type { IExportCommandOutput } from "./IExportCommandOutput";
import { checkExportInterruption } from "./checkExportInterruption";
import { loadExportWriter } from "./loadExportWriter";
import { publishExport } from "./publishExport";
import { readExportCommand } from "./readExportCommand";
import { readExportSource } from "./readExportSource";
import { resolveExportOutput } from "./resolveExportOutput";
import { runTimelineExport } from "./runTimelineExport";
import { useExportLease } from "./useExportLease";

/**
 * Preview or publish without a browser. The first interruption requests
 * cleanup. A repeated signal retains Node's normal termination semantics.
 * Only the caller prints the final outcome, after disposal.
 */
export async function runExportCommand(
  root: string,
  args: readonly string[],
): Promise<IExportCommandOutput> {
  const controller: AbortController = new AbortController();
  const signal: AbortSignal = controller.signal;
  process.once("SIGINT", cancel);
  process.once("SIGTERM", cancel);
  try {
    const options: IExportCommandOptions = readExportCommand(args);
    if (options.out !== undefined) await resolveExportOutput(root, options.out);
    const { AutoMovieExport }: typeof import("@automovie/exchange") = await awaitProductionLoad(
      signal,
      loadExportWriter,
    );
    const module: IAutoMovieExportModule | IAutoMovieExportTimelineModule =
      await readExportSource(root, options.module, signal);
    if ("exportTimeline" in module)
      return await runTimelineExport(
        root,
        options,
        AutoMovieExport.timeline,
        module.exportTimeline,
        signal,
      );
    const authored: IAutoMovieExportRequest | undefined = module.exportRequest;
    if (!authored)
      throw new Error("The module must provide a typed exportRequest.");
    const outputBytes: number = Math.min(
      options.maximum ?? Number.MAX_SAFE_INTEGER,
      authored.limits.outputBytes,
    );
    const request: IAutoMovieExportRequest = {
      ...authored,
      target: {
        ...authored.target,
        format: options.format ?? authored.target.format,
      },
      limits: { ...authored.limits, outputBytes },
      allow: options.strict ? [] : authored.allow,
    };
    signal.throwIfAborted();
    const admitted: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit(
      {
        source: module.exportSource,
        request,
      },
    );
    if (!admitted.success)
      return { exitCode: 1, line: JSON.stringify(admitted) };
    const prepared: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> = await useExportLease(
      admitted.value,
      async (): ReturnType<IAutoMovieExportAdmission["prepare"]> => {
        await checkExportInterruption(signal);
        return admitted.value.prepare(module.resolveExportResource, signal);
      },
    );
    if (!prepared.success)
      return { exitCode: 1, line: JSON.stringify(signal.aborted ? { ...prepared, aborted: true } : prepared) };
    const plan: IAutoMovieExportPrepared = prepared.value;
    const result: IExportCommandOutput = await useExportLease(plan, async (): Promise<IExportCommandOutput> => {
      signal.throwIfAborted();
      const report: string = JSON.stringify(plan.report);
      if (options.out === undefined) return { exitCode: 0, line: report };
      await checkExportInterruption(signal);
      const sidecar: IAutoMovieExportFile | undefined = options.report === undefined ? undefined : {
        name: options.report, mimeType: "application/json", bytes: new TextEncoder().encode(report),
      };
      if (sidecar && sidecar.bytes.length > outputBytes - plan.bytes)
        throw new Error("The file set and requested audit report exceed the delivery limit.");
      const written: ReturnType<IAutoMovieExportPrepared["write"]> = plan.write();
      if (!written.success)
        return { exitCode: 1, line: JSON.stringify(written) };
      if (written.value.cleanupError)
        return {
          exitCode: 1,
          line: JSON.stringify({ success: false, errors: [written.value.cleanupError], value: plan.report }),
        };
      const files: readonly IAutoMovieExportFile[] = written.value.files;
      await checkExportInterruption(signal);
      await publishExport(root, options.out, sidecar ? [...files, sidecar] : files, signal);
      return { exitCode: 0, line: report };
    });
    // A successful rename commits the delivery, even if a signal arrives later.
    if (options.out === undefined) await checkExportInterruption(signal);
    return result;
  } catch (cause) {
    return {
      exitCode: 1,
      line: JSON.stringify({
        success: false,
        aborted: signal.aborted || undefined,
        errors: [{
          domain: "export", kind: signal.aborted ? "cancelled" : "host",
          reason: describeCliError(cause).trimEnd() || "Unknown export failure.",
        }],
      }),
    };
  } finally {
    process.off("SIGINT", cancel);
    process.off("SIGTERM", cancel);
  }

  function cancel(): void {
    controller.abort();
  }
}
