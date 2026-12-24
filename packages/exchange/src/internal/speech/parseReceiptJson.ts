import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";

/** Parse the bytes of a receipt as one JSON object, or `null` with a finding. */
export function parseReceiptJson(
  bytes: Uint8Array,
  findings: IAutoMovieGltfInspection.IFinding[],
): Record<string, unknown> | null {
  let fault: string = "It is not a JSON object.";
  try {
    const value: unknown = JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(bytes),
    );
    if (typeof value === "object" && value !== null && !Array.isArray(value))
      return value as Record<string, unknown>;
  } catch (cause) {
    fault =
      `It is not UTF-8 JSON: ${cause instanceof Error ? cause.message : String(cause)}.`;
  }
  findings.push({
    path: "json",
    reason: `${fault} What the sound and the line tell was taken, and the rest was left blank.`,
  });
  return null;
}
