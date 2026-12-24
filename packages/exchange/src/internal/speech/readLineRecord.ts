import type { IAutoMovieProductionLineReceipt } from "@automovie/interface";

import type { ILineSource } from "./ILineSource";

/**
 * Read what every record of a spoken line states, whoever made it: the line and its
 * text, and the rate, length and digest of the sound.
 *
 * The measured numbers and digest are returned, and a finding names each that the
 * receipt states otherwise. A text that the receipt lacks comes from the line.
 *
 * @param digest Field of the receipt that states the digest.
 */
export function readLineRecord(
  source: ILineSource,
  digest: "soundDigest" | "pcmDigest",
): Pick<
  IAutoMovieProductionLineReceipt,
  "line" | "text" | "sourceSampleRate" | "sourceSamples"
> {
  const { record, line, findings }: ILineSource = source;
  function words(field: "line" | "text", wanted: string): string {
    const stated: unknown = record[field];
    if (typeof stated !== "string" || stated === "") {
      findings.push({
        path: field,
        reason: `The receipt gives none. ${JSON.stringify(wanted)} of the line was taken.`,
      });
      return wanted;
    }
    if (stated !== wanted)
      findings.push({
        path: field,
        reason: `The receipt records ${JSON.stringify(stated)}, but the line has ${JSON.stringify(wanted)}. The sound was read as this line.`,
      });
    return stated;
  }
  function measured<Value>(field: string, value: Value): Value {
    if (record[field] !== value)
      findings.push({
        path: field,
        reason: `The receipt records ${JSON.stringify(record[field] ?? null)}, but the sound has ${JSON.stringify(value)}, which was taken.`,
      });
    return value;
  }
  const read: ReturnType<typeof readLineRecord> = {
    line: words("line", line.id),
    text: words("text", line.text),
    sourceSampleRate: measured("sourceSampleRate", source.sampleRate),
    sourceSamples: measured("sourceSamples", source.frames),
  };
  measured(digest, source.digest);
  return read;
}
