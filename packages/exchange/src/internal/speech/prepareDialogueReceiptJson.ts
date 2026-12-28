import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import { parseReceiptJson } from "./parseReceiptJson";

/**
 * Parse a UTF-8 dialogue receipt JSON buffer once so multiple lines sharing
 * the same receipt path can each validate independently without re-parsing.
 */
export function prepareDialogueReceiptJson(bytes: Uint8Array): {
  readonly record: Record<string, unknown> | null;
  readonly findings: readonly IAutoMovieGltfInspection.IFinding[];
} {
  const findings: IAutoMovieGltfInspection.IFinding[] = [];
  const record: Record<string, unknown> | null = parseReceiptJson(
    bytes,
    findings,
  );
  return { record, findings };
}
