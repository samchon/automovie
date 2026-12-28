import type { AutoMovieExport } from "@automovie/exchange";
import type {
  IAutoMovieExportError,
  IAutoMovieExportFile,
  IAutoMovieResult,
} from "@automovie/interface";

import { checkInterruption } from "../command/checkInterruption";
import { describeCliError } from "../command/describeCliError";
import { awaitProductionLoad } from "../production/imports/awaitProductionLoad";
import type { IExportCommandOptions } from "./IExportCommandOptions";
import type { IExportCommandOutput } from "./IExportCommandOutput";
import { loadExportWriter } from "./loadExportWriter";
import { publishExport } from "./publishExport";
import { readExportCommand } from "./readExportCommand";
import { readExportSource } from "./readExportSource";
import { resolveExportOutput } from "./resolveExportOutput";
import { selectExportWriter } from "./selectExportWriter";
import { useExportLease } from "./useExportLease";

/**
 * Preview or publish without a browser. The report names under `findings` what the
 * delivery goes on without, and a strict one refuses there. Only the caller prints
 * the final outcome, after disposal.
 *
 * @param abortSignal Stops the export until its files are published. An aborted
 *   export releases what it holds and tells so in its line.
 */
export async function runExportCommand(
  root: string,
  args: readonly string[],
  abortSignal?: AbortSignal,
): Promise<IExportCommandOutput> {
  const signal: AbortSignal = abortSignal ?? new AbortController().signal;
  const findings: IAutoMovieExportError[] = [];
  let refusal: IAutoMovieResult.IFailure<object | null, IAutoMovieExportError> | undefined;
  function collect<T>(result: IAutoMovieResult<T, IAutoMovieExportError, object | null>): void {
    if (result.warnings?.length) findings.push(...result.warnings);
    if (!result.success) refusal = result;
  }
  function refused(): IExportCommandOutput {
    return {
      exitCode: 1,
      line: JSON.stringify({
        ...refusal,
        aborted: signal.aborted || undefined,
        warnings: findings.length ? findings : undefined,
      }),
    };
  }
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
    collect(admitted);
    if (!admitted.success) return refused();
    const admission: AutoMovieExport.IWriterAdmission = admitted.value;
    const prepared: Awaited<ReturnType<AutoMovieExport.IWriterAdmission["prepare"]>> = await useExportLease(
      admission,
      async (): ReturnType<AutoMovieExport.IWriterAdmission["prepare"]> => {
        await checkInterruption(signal);
        const result = await admission.prepare(signal);
        collect(result);
        return result;
      },
    );
    if (!prepared.success) return refused();
    const plan: AutoMovieExport.IWriterPrepared = prepared.value;
    // The report's text and its file, until another finding joins it.
    let line: string | undefined;
    let report: IAutoMovieExportFile | undefined;
    const result: IExportCommandOutput = await useExportLease(plan, async (): Promise<IExportCommandOutput> => {
      signal.throwIfAborted();
      if (options.out === undefined) return { exitCode: 0, line: describe() };
      await checkInterruption(signal);
      audit();
      const written: ReturnType<AutoMovieExport.IWriterPrepared["write"]> = plan.write();
      collect(written);
      if (!written.success) return refused();
      if (written.warnings?.length) {
        line = undefined;
        report = undefined;
      }
      const sidecar: IAutoMovieExportFile | undefined = audit();
      const files: readonly IAutoMovieExportFile[] = written.value.files;
      await checkInterruption(signal);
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
        line ??= JSON.stringify(findings.length === 0 ? plan.report : { ...plan.report, findings });
        return line;
      }

      /** The requested report, once it and the files are known to fit. */
      function audit(): IAutoMovieExportFile | undefined {
        if (options.report !== undefined)
          report ??= {
            name: options.report, mimeType: "application/json", bytes: new TextEncoder().encode(describe()),
          };
        const limit: number = plan.maximumBytes ?? options.maximum ?? Infinity;
        if (plan.bytes + (report?.bytes.length ?? 0) > limit)
          throw new Error("The file set and requested audit report exceed the delivery limit.");
        return report;
      }
    });
    // A successful rename commits the delivery, even if a signal arrives later.
    if (options.out === undefined) await checkInterruption(signal);
    return result;
  } catch (cause) {
    return {
      exitCode: 1,
      line: JSON.stringify({
        ...refusal,
        success: false,
        aborted: signal.aborted || undefined,
        warnings: findings.length ? findings : undefined,
        errors: [...(refusal?.errors ?? []), {
          domain: "export", kind: signal.aborted ? "cancelled" : "host",
          reason: describeCliError(cause).trimEnd() || "Unknown export failure.",
        }],
      }),
    };
  }
}
