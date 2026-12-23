import type { IEvidenceMarkdownReference } from "@wrtnlabs/evidence";

import { BODY_ROOT } from "../manuscript/BODY_ROOT";

/** Screenplay files, which scenes and films cite. */
export const SCREENPLAY_TEXT: Omit<IEvidenceMarkdownReference, "symbol"> = {
  type: "markdown",
  files: [`${BODY_ROOT}/screenplay/**/*.md`],
};
