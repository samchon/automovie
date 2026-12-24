import type { IAutoMovieProductionLineReceipt } from "@automovie/interface";

/**
 * Check what every record of a spoken line states, whoever made it: the line and
 * its text, and the rate and length of the sound. `checkLinePhonemes` checks the
 * phonemes once the length is compared with the file, so a wrong length is not
 * reported as a wrong phoneme.
 */
export function checkLineRecord(
  record: Record<string, unknown>,
  line: { readonly id: string; readonly text: string },
  fail: (field: string, message: string) => never,
): asserts record is Record<string, unknown> &
  Pick<
    IAutoMovieProductionLineReceipt,
    "line" | "text" | "sourceSampleRate" | "sourceSamples"
  > {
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
}
