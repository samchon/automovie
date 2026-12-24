import type { IAutoMovieProductionCheckCapture } from "@automovie/interface";
import * as path from "node:path";

import type { AutoMovieHostProduction } from "../../../../production/AutoMovieHostProduction";
import { hashBytes } from "../../../file/hashBytes";
import { hashFile } from "../../../file/hashFile";
import { hashText } from "../../../file/hashText";
import { inspectProductionCheckCapture } from "../inspectProductionCheckCapture";
import { readProductionCheckRecord } from "../readProductionCheckRecord";

/**
 * Judges one diagnostic of a capture record. A run writes the record again and
 * keeps the digest of its bytes. A record without a receipt counts only in the
 * clean checkout of the commit it names.
 */
export const CAPTURE_CHECK: AutoMovieHostProduction.ICheckKind<IAutoMovieProductionCheckCapture> =
  {
    kind: "capture",
    read: async (check, context, receipt) => {
      const evidence: string = check.record;
      const record: Awaited<ReturnType<typeof readProductionCheckRecord>> =
        await readProductionCheckRecord(path.resolve(context.root, evidence));
      if (record === "missing")
        return {
          state: "not-run",
          message: "Capture the scoped subject to write its record.",
          evidence,
        };
      if (record === "damaged")
        return {
          state: "unobserved",
          message:
            "The JSON record is damaged. Restore its record or refresh this capture.",
          evidence,
        };
      if (receipt !== null) {
        if (
          receipt.observation !== hashBytes(record.bytes) ||
          !(await receipt.isCurrent())
        )
          return {
            state: "stale",
            message:
              "The check, input files or recorded bytes changed. Refresh the capture.",
            evidence,
          };
      } else if (
        check.inputs !== undefined ||
        !(await context.isCheckoutRevision(
          (record.value as { revision?: unknown } | null)?.revision,
        ))
      )
        return {
          state: "unobserved",
          message:
            "Capture input identity is unknown. Declare the scoped files and refresh through check --run.",
          evidence,
        };
      return inspectProductionCheckCapture(
        check,
        record.value,
        context.root,
        context.hashFile,
      );
    },
    run: {
      format: 1,
      text: {
        operation: "capture",
        stale: "The check or its input files changed. Refresh the capture.",
        changed: "Inputs changed during capture. Run it again.",
      },
      admits: (check) => check.capture !== undefined,
      inputs: (check, context) => context.hashInputs(check.inputs ?? []),
      execute: async (check, context) => {
        const recordPath: string = path.resolve(context.root, check.record);
        let serialized: string | undefined;
        try {
          if (context.capture === undefined || check.capture === undefined)
            throw new Error("Running this check requires a capture adapter.");
          await context.capture({
            root: context.root,
            env: context.env,
            args: check.capture,
            expectedRecord: recordPath,
            recorded: (_file: string, text: string): void => {
              serialized = text;
            },
          });
          if (serialized === undefined)
            throw new Error(
              `The configured capture did not complete ${check.record}.`,
            );
        } catch (error) {
          return {
            outcome: {
              state: "failed",
              message: error instanceof Error ? error.message : String(error),
            },
            retained: false,
          };
        }
        const sha256: string = hashText(serialized);
        const outcome: AutoMovieHostProduction.ICheckOutcome =
          await inspectProductionCheckCapture(
            check,
            JSON.parse(serialized) as unknown,
            context.root,
            context.hashFile,
          );
        if ((await hashFile(recordPath)) !== sha256)
          return {
            outcome: {
              state: "stale",
              message: "Another capture replaced the record. Refresh it again.",
              evidence: check.record,
            },
            retained: false,
          };
        return { outcome, observation: sha256 };
      },
    },
  };
