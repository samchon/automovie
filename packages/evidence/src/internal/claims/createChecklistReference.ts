import type { IEvidenceMarkdownReference } from "@wrtnlabs/evidence";

/** Select checklist files whose every item each host answers for itself. */
export function createChecklistReference(
  root: string,
  files: readonly string[],
): IEvidenceMarkdownReference {
  return {
    type: "markdown",
    root,
    files: [...files],
    symbol: "h2",
    checklist: true,
  };
}
