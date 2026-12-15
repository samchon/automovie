import type {
  IAutoMovieHumanBodyLane,
  IAutoMovieHumanBodyTree,
  IAutoMovieLoftContract,
} from "@automovie/interface";

import { humanBodyPublicationOf } from "../body-publication/humanBodyPublicationOf";
import { humanBodyTreeRealize } from "../body-tree/humanBodyTreeRealize";

/**
 * Realize the exact production root without redefining its originals.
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
  return humanBodyPublicationOf(realized.chains, [realized.body], diagnostics);
}
