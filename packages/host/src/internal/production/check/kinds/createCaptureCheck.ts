import type { IAutoMovieProductionCheckCapture } from "@automovie/interface";
import * as path from "node:path";

import type { AutoMovieHostProduction } from "../../../../production/AutoMovieHostProduction";
import { createStableFileReader } from "../../../file/createStableFileReader";
import { hashBytes } from "../../../file/hashBytes";
import { hashText } from "../../../file/hashText";
import { readErrorCode } from "../../../file/readErrorCode";
import { inspectProductionCheckCapture } from "../inspectProductionCheckCapture";
import { readProductionCheckRecord } from "../readProductionCheckRecord";

/**
 * Judges one diagnostic of a capture record. A run writes the record again and
 * keeps the digest of its bytes. A record without a receipt counts only in the
 * clean checkout of the commit it names.
 *
 * The checks of one run share a record: they read it once while it stays the
 * same, and draw it once for the same arguments and input bytes.
 */
export function createCaptureCheck(): AutoMovieHostProduction.ICheckKind<IAutoMovieProductionCheckCapture> {
  const readRecord: (file: string) => Promise<IRecord | "missing" | "damaged"> =
    createStableFileReader(readKeptRecord);
  const drawings: Map<string, IDrawing> = new Map();
  // The inputs of the check that is about to run, which sign it and its drawing.
  let signed: ISignedInputs | null = null;
  return {
    kind: "capture",
    read: async (check, context, receipt) => {
      const evidence: string = check.record;
      const record: IRecord | "missing" | "damaged" = await readRecord(
        path.resolve(context.root, evidence),
      );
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
          receipt.observation !== record.digest() ||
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
      inputs: async (check, context) => {
        const inputs: ISignedInputs["inputs"] = await context.hashInputs(
          check.inputs ?? [],
        );
        signed = { check, inputs };
        return inputs;
      },
      execute: async (check, context) => {
        const recordPath: string = path.resolve(context.root, check.record);
        const inputs: ISignedInputs["inputs"] =
          signed?.check === check
            ? signed.inputs
            : await context.hashInputs(check.inputs ?? []);
        const key: string = JSON.stringify([check.capture ?? null, inputs]);
        let drawing: IDrawing | undefined = drawings.get(recordPath);
        if (
          drawing?.key !== key ||
          (drawing.sha256 !== null &&
            drawing.sha256 !== (await digestKept(recordPath, context)))
        ) {
          drawing = await drawRecord(check, context, recordPath, key);
          drawings.set(recordPath, drawing);
        }
        if (drawing.sha256 === null)
          return {
            outcome: { state: "failed", message: drawing.message },
            retained: false,
          };
        const outcome: AutoMovieHostProduction.ICheckOutcome =
          await inspectProductionCheckCapture(
            check,
            drawing.value,
            context.root,
            context.hashFile,
          );
        if ((await context.hashFile(recordPath)) !== drawing.sha256)
          return {
            outcome: {
              state: "stale",
              message: "Another capture replaced the record. Refresh it again.",
              evidence: check.record,
            },
            retained: false,
          };
        return { outcome, observation: drawing.sha256 };
      },
    },
  };
}

/** Read a record whose digest is made when a receipt first asks for it. */
async function readKeptRecord(
  file: string,
): Promise<IRecord | "missing" | "damaged"> {
  const record: Awaited<ReturnType<typeof readProductionCheckRecord>> =
    await readProductionCheckRecord(file);
  if (record === "missing" || record === "damaged") return record;
  const { bytes, value }: typeof record = record;
  let sha256: string | null = null;
  return { value, digest: (): string => (sha256 ??= hashBytes(bytes)) };
}

/** Digest the record on disk, or tell with `null` that it is gone. */
async function digestKept(
  recordPath: string,
  context: AutoMovieHostProduction.ICheckContext,
): Promise<string | null> {
  try {
    return await context.hashFile(recordPath);
  } catch (error) {
    if (readErrorCode(error) !== "ENOENT") throw error;
    return null;
  }
}

/** Run the capture that a check authors, and keep the record or the failure. */
async function drawRecord(
  check: IAutoMovieProductionCheckCapture,
  context: AutoMovieHostProduction.ICheckContext,
  recordPath: string,
  key: string,
): Promise<IDrawing> {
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
      key,
      sha256: null,
      message: error instanceof Error ? error.message : String(error),
    };
  }
  return {
    key,
    sha256: hashText(serialized),
    value: JSON.parse(serialized) as unknown,
  };
}

/** A record as it lies on disk. */
interface IRecord {
  readonly value: unknown;

  /** SHA-256 of its bytes. */
  digest(): string;
}

/** One capture of this run: its record with the digest of its bytes, or its failure. */
type IDrawing = {
  /** The arguments and the input digests that it was drawn from. */
  readonly key: string;
} & (
  | { readonly sha256: string; readonly value: unknown }
  | { readonly sha256: null; readonly message: string }
);

/** The input digests that a check was signed with. */
interface ISignedInputs {
  readonly check: IAutoMovieProductionCheckCapture;
  readonly inputs: readonly (readonly [name: string, sha256: string])[];
}
