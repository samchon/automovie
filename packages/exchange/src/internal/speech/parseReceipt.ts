import type { IAutoMovieProductionTtsReceipt } from "@automovie/interface";

import { checkLineRecord } from "./checkLineRecord";
import { parseReceiptJson } from "./parseReceiptJson";

/**
 * Parse the receipt of a generated line: what every record of a line states, and
 * the fields that one kind of speech program writes.
 *
 * @todo Waits for the interface: `IAutoMovieProductionTtsReceipt` must be a record
 *   of any spoken line with an unread origin. Then `admitRecordedLine` replaces
 *   this check and its version number.
 */
export function parseReceipt(
  bytes: Uint8Array,
  line: { readonly id: string; readonly text: string },
  fail: (field: string, message: string) => never,
): IAutoMovieProductionTtsReceipt {
  const record: Record<string, unknown> = parseReceiptJson(bytes, fail);
  if (record.version !== 7)
    fail(
      "version",
      `is version ${JSON.stringify(record.version)}; only version 7 receipts are admitted, and an older receipt lacks the text and inference arguments its line needs, so record the line again.`,
    );
  for (const field of [
    "cacheKey",
    "model",
    "modelRevision",
    "generatedAt",
    "pcmDigest",
  ])
    if (typeof record[field] !== "string" || record[field] === "")
      fail(field, "must be a nonempty string.");
  checkLineRecord(record, line, fail);
  const conditioning: unknown = record.conditioning;
  const mode: unknown =
    typeof conditioning === "object" && conditioning !== null
      ? (conditioning as Record<string, unknown>).mode
      : undefined;
  const voice: unknown =
    mode === "voice"
      ? (conditioning as Record<string, unknown>).voice
      : mode === "reference-audio"
        ? (conditioning as Record<string, unknown>).referenceDigest
        : undefined;
  if (typeof voice !== "string" || voice === "")
    fail(
      "conditioning",
      'must be { mode: "voice", voice } or { mode: "reference-audio", referenceDigest } with a nonempty string.',
    );
  const argumentsRecord: unknown = record.inferenceArguments;
  if (
    typeof argumentsRecord !== "object" ||
    argumentsRecord === null ||
    Array.isArray(argumentsRecord) ||
    Object.values(argumentsRecord).some(
      (argument: unknown): boolean =>
        typeof argument !== "string" &&
        typeof argument !== "boolean" &&
        typeof argument !== "number",
    )
  )
    fail(
      "inferenceArguments",
      "must be an object of string, number and boolean values.",
    );
  if (
    typeof record.generatorProvenance !== "object" ||
    record.generatorProvenance === null
  )
    fail("generatorProvenance", "must be an object.");
  if (Array.isArray(record.runtimeAssets) === false)
    fail("runtimeAssets", "must be an array.");
  const aligner: unknown = record.aligner;
  if (
    aligner !== undefined &&
    (typeof aligner !== "object" ||
      aligner === null ||
      typeof (aligner as Record<string, unknown>).model !== "string" ||
      typeof (aligner as Record<string, unknown>).revision !== "string")
  )
    fail("aligner", "must be { model, revision } with string values.");

  // Every field read above has its declared type, so the record is the receipt.
  return record as unknown as IAutoMovieProductionTtsReceipt;
}
