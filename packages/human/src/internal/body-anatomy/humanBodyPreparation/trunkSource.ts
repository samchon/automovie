import type { IAutoMovieHumanBodyLane, IAutoMovieHumanBodySources, IAutoMovieHumanTrunkBuild, IAutoMovieLoftContract } from "@automovie/interface";
import { AutoMovieHumanTrunkBuild } from "../../../generation/AutoMovieHumanTrunkBuild";

import { bodyInput } from "./bodyInput";

export function trunkSource(
  context: IAutoMovieHumanBodySources.IOriginal,
  input?: IAutoMovieHumanBodyLane.IInput,
): IAutoMovieHumanTrunkBuild.IOutput {
  if (context.trunk !== undefined) return context.trunk;
  const diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [];
  const original: IAutoMovieHumanTrunkBuild.IInput =
    AutoMovieHumanTrunkBuild.withHead(
      (input ?? bodyInput(context)).trunk,
      context.common().upperSupport,
      diagnostics,
    );
  const result: IAutoMovieHumanTrunkBuild.IOutput =
    AutoMovieHumanTrunkBuild.define(original);
  return { ...result, diagnostics: [...diagnostics, ...result.diagnostics] };
}
