import { prefixFiles } from "../selection/prefixFiles";
import { PACKAGE_DOCS_ROOT } from "./PACKAGE_DOCS_ROOT";

/**
 * Mirrors selected manuscript files under detached construction evidence.
 */
export function createEvidenceFiles(
  symbol: "file" | "h2",
  files: readonly string[],
): string[] {
  return prefixFiles(
    `${PACKAGE_DOCS_ROOT}/evidence/construction/${symbol === "file" ? "files" : "units"}`,
    files,
  );
}
