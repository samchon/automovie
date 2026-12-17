import type { IAutoMovieProductionTtsReceipt } from "@automovie/interface";

/**
 * Parse the receipt bytes and check the type of every field admission reads or
 * the receipt requires.
 */
export function parseReceipt(
  bytes: Uint8Array,
  fail: (field: string, message: string) => never,
): IAutoMovieProductionTtsReceipt {
  let value: unknown;
  try {
    value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch (cause) {
    return fail(
      "json",
      `is not UTF-8 JSON: ${cause instanceof Error ? cause.message : String(cause)}`,
    );
  }
  if (typeof value !== "object" || value === null || Array.isArray(value))
    return fail("json", "is not a JSON object.");
  const record: Record<string, unknown> = value as Record<string, unknown>;
  if (record.version !== 7)
    fail(
      "version",
      `is version ${JSON.stringify(record.version)}; only version 7 receipts are admitted, and an older receipt lacks the text and inference arguments its line needs, so record the line again.`,
    );
  for (const field of [
    "line",
    "text",
    "cacheKey",
    "model",
    "modelRevision",
    "generatedAt",
    "pcmDigest",
  ])
    if (typeof record[field] !== "string" || record[field] === "")
      fail(field, "must be a nonempty string.");
  for (const field of ["sourceSampleRate", "sourceSamples"]) {
    const count: unknown = record[field];
    if (typeof count !== "number" || !Number.isSafeInteger(count) || count <= 0)
      fail(field, "must be a positive safe integer.");
  }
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
  if (
    record.phonemeChunks !== undefined &&
    (Array.isArray(record.phonemeChunks) === false ||
      record.phonemeChunks.some(
        (chunk: unknown): boolean =>
          typeof chunk !== "object" ||
          chunk === null ||
          typeof (chunk as Record<string, unknown>).phonemes !== "string",
      ))
  )
    fail(
      "phonemeChunks",
      "must be an array of { phonemes, startSample, endSample } records.",
    );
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
