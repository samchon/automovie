import type { IAutoMovieHumanBodyLane, IAutoMovieHumanBodyTree, IAutoMovieLoftContract } from "@automovie/interface";
import { AutoMovieHumanBodyPublication } from "../../../generation/AutoMovieHumanBodyPublication";
import { AutoMovieHumanBodyTree } from "../../../generation/AutoMovieHumanBodyTree";

export function realize(
  definition: IAutoMovieHumanBodyLane.IDefinition,
): IAutoMovieHumanBodyLane.IOutput {
  const diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [
    ...definition.diagnostics,
  ];
  if (definition.root === null)
    return AutoMovieHumanBodyPublication.of([], [], diagnostics);
  const realized: IAutoMovieHumanBodyTree.IOutput =
    AutoMovieHumanBodyTree.realize(
      "body",
      definition.root,
      definition.limits,
      diagnostics,
      definition.sourceParts,
    );
  return AutoMovieHumanBodyPublication.of(
    realized.chains,
    [realized.body],
    diagnostics,
  );
}
