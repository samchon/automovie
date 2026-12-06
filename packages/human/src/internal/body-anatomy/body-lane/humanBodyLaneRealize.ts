import type { IAutoMovieHumanBodyLane, IAutoMovieHumanBodyTree, IAutoMovieLoftContract } from "@automovie/interface";
import { humanBodyPublicationOf } from "../body-publication/humanBodyPublicationOf";
import { humanBodyTreeRealize } from "../body-tree/humanBodyTreeRealize";

/**
 * Realize the exact production root without redefining its originals.
 *
 * @evidence contracts/common.md#principled-implementation Sends the supplied definition's identical root and limits to the existing body-tree realizer.
 * @evidence contracts/common.md#clear-and-simple-design Keeps full solid realization separate from source construction.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts A missing trunk retains its real failure and empty publication; no fixture or substitute surface is made.
 * @evidence contracts/common.md#meaningful-documentation Distinguishes definition diagnostics from new final-realization diagnostics.
 * @evidence contracts/performance.md#efficient-algorithms Requests one engine realization of the source leaves rather than preceding it with unrequested body raw lofts. Explicit inspection raw is separate and is not an engine preloft cache.
 * @evidence contracts/performance.md#reuse-equivalent-work Consumes the already assembled tree and source diagnostics.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Copies diagnostics before realization so the borrowed definition remains unmodified.
 */
export function humanBodyLaneRealize(
  definition: IAutoMovieHumanBodyLane.IDefinition,
): IAutoMovieHumanBodyLane.IOutput {
  const diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [
    ...definition.diagnostics,
  ];
  if (definition.root === null)
    return humanBodyPublicationOf([], [], diagnostics);
  const realized: IAutoMovieHumanBodyTree.IOutput =
    humanBodyTreeRealize(
      "body",
      definition.root,
      definition.limits,
      diagnostics,
      definition.sourceParts,
    );
  return humanBodyPublicationOf(
    realized.chains,
    [realized.body],
    diagnostics,
  );
}
