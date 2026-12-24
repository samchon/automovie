import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { findRepeatedJsonMember } from "./findRepeatedJsonMember";

/**
 * Decode strict UTF-8 JSON.
 *
 * A member that an object names twice has its last value, and NUL bytes that pad the
 * end are cut off. Findings say both.
 *
 * @throws On bytes that are no UTF-8 or no JSON.
 */
export function decodeJson(
  bytes: Uint8Array,
  findings: IAutoMovieGltfInspection.IFinding[],
): unknown {
  let end: number = bytes.byteLength;
  while (end > 0 && bytes[end - 1] === 0) --end;
  let text: string;
  let value: unknown;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(
      bytes.subarray(0, end),
    );
    value = JSON.parse(text);
  } catch (error) {
    throw new Error(
      `External model JSON is invalid: ${(error as Error).message}.`,
    );
  }
  if (end !== bytes.byteLength)
    findings.push({
      path: "JSON",
      reason: "NUL bytes pad the text, where the format asks for spaces.",
    });
  const repeated: string | null = findRepeatedJsonMember(text);
  if (repeated !== null)
    findings.push({
      path: "JSON",
      reason: `An object has the member ${JSON.stringify(repeated)} twice. The last one was read.`,
    });
  return value;
}
