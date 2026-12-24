import type { AutoMovieExport } from "@automovie/exchange";
import type {
  IAutoMovieExportError,
  IAutoMovieExportFile,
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
import { selectExportWriter } from "./selectExportWriter";
import { useExportLease } from "./useExportLease";

/**
 * Preview or publish without a browser. The report names under `findings` what the
 * delivery goes on without, and a strict one refuses there. The first interruption
 * requests cleanup. A repeated signal retains Node's normal termination semantics.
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
    const { AutoMovieExport: exchange }: typeof import("@automovie/exchange") = await awaitProductionLoad(
      signal,
      loadExportWriter,
    );
    const module: AutoMovieExport.IModule = await readExportSource(
      root,
      options.module,
      signal,
    );
    const writer: AutoMovieExport.IWriter = selectExportWriter(
      exchange.writers(module),
      options.format,
    );
    signal.throwIfAborted();
    const admitted: ReturnType<AutoMovieExport.IWriter["admit"]> = writer.admit(
      module,
      {
        strict: options.strict,
        maximumBytes: options.maximum,
      },
    );
    if (!admitted.success)
      return { exitCode: 1, line: JSON.stringify(admitted) };
    const admission: AutoMovieExport.IWriterAdmission = admitted.value;
    const prepared: Awaited<ReturnType<AutoMovieExport.IWriterAdmission["prepare"]>> = await useExportLease(
      admission,
      async (): ReturnType<AutoMovieExport.IWriterAdmission["prepare"]> => {
        await checkExportInterruption(signal);
        return admission.prepare(signal);
      },
    );
    if (!prepared.success)
      return { exitCode: 1, line: JSON.stringify(signal.aborted ? { ...prepared, aborted: true } : prepared) };
    const plan: AutoMovieExport.IWriterPrepared = prepared.value;
    const findings: IAutoMovieExportError[] = [
      ...(admitted.warnings ?? []),
      ...(prepared.warnings ?? []),
    ];
    const result: IExportCommandOutput = await useExportLease(plan, async (): Promise<IExportCommandOutput> => {
      signal.throwIfAborted();
      if (options.out === undefined) return { exitCode: 0, line: describe() };
      await checkExportInterruption(signal);
      audit();
      const written: ReturnType<AutoMovieExport.IWriterPrepared["write"]> = plan.write();
      if (!written.success)
        return { exitCode: 1, line: JSON.stringify(written) };
      findings.push(...(written.warnings ?? []));
      const sidecar: IAutoMovieExportFile | undefined = audit();
      const files: readonly IAutoMovieExportFile[] = written.value.files;
      await checkExportInterruption(signal);
      await publishExport(root, options.out, sidecar ? [...files, sidecar] : files, signal);
      // The files are whole. Only the source could not be released after them.
      if (written.value.cleanupError)
        return {
          exitCode: 1,
          line: JSON.stringify({
            success: false,
            errors: [written.value.cleanupError],
            value: plan.report,
            ...(findings.length === 0 ? {} : { warnings: findings }),
          }),
        };
      return { exitCode: 0, line: describe() };

      function describe(): string {
        return JSON.stringify(findings.length === 0 ? plan.report : { ...plan.report, findings });
      }

      /** The requested report, once it and the files are known to fit. */
      function audit(): IAutoMovieExportFile | undefined {
        const file: IAutoMovieExportFile | undefined = options.report === undefined ? undefined : {
          name: options.report, mimeType: "application/json", bytes: new TextEncoder().encode(describe()),
        };
        const limit: number = plan.maximumBytes ?? options.maximum ?? Infinity;
        if (plan.bytes + (file?.bytes.length ?? 0) > limit)
          throw new Error("The file set and requested audit report exceed the delivery limit.");
        return file;
      }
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
