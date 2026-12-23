import type {
  IAutoMovieProductionLineReceipt,
  IAutoMovieProductionPhonemeChunk,
} from "@automovie/interface";

/**
 * Check what every record of a spoken line states, whoever made it: the line and
 * its text, the rate and length of the sound, and optional phonemes in order.
 */
export function checkLineRecord(
  record: Record<string, unknown>,
  line: { readonly id: string; readonly text: string },
  fail: (field: string, message: string) => never,
): asserts record is Record<string, unknown> &
  Pick<
    IAutoMovieProductionLineReceipt,
    "line" | "text" | "sourceSampleRate" | "sourceSamples"
  > & { phonemeChunks?: IAutoMovieProductionPhonemeChunk[] } {
  for (const field of ["line", "text"])
    if (typeof record[field] !== "string" || record[field] === "")
      fail(field, "must be a nonempty string.");
  for (const field of ["sourceSampleRate", "sourceSamples"]) {
    const count: unknown = record[field];
    if (typeof count !== "number" || !Number.isSafeInteger(count) || count <= 0)
      fail(field, "must be a positive safe integer.");
  }
  if (record.line !== line.id)
    fail(
      "line",
      `belongs to line "${String(record.line)}", not to line "${line.id}".`,
    );
  if (record.text !== line.text)
    fail(
      "text",
      `records the text ${JSON.stringify(record.text)}, but line "${line.id}" says ${JSON.stringify(line.text)}.`,
    );
  const chunks: unknown = record.phonemeChunks;
  if (chunks === undefined) return;
  if (!Array.isArray(chunks))
    fail(
      "phonemeChunks",
      "must be an array of { phonemes, startSample, endSample } records.",
    );
  const samples: number = record.sourceSamples as number;
  let previousEnd: number = 0;
  for (const [index, chunk] of (chunks as unknown[]).entries()) {
    const { phonemes, startSample, endSample }: Record<string, unknown> =
      typeof chunk === "object" && chunk !== null
        ? (chunk as Record<string, unknown>)
        : {};
    const held: boolean =
      typeof phonemes === "string" &&
      phonemes.trim().length !== 0 &&
      Number.isSafeInteger(startSample) &&
      Number.isSafeInteger(endSample) &&
      (startSample as number) >= previousEnd &&
      (endSample as number) > (startSample as number) &&
      (endSample as number) <= samples;
    if (!held)
      fail(
        `phonemeChunks[${index}]`,
        `spans samples ${String(startSample)} to ${String(endSample)} with phonemes ${JSON.stringify(phonemes)}; a chunk carries phonemes over a nonempty interval inside [0, ${samples}] that starts at or after the previous chunk's end ${previousEnd}.`,
      );
    previousEnd = endSample as number;
  }
}
