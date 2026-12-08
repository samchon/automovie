import type {
  IAutoMovieHumanBodyLane,
  IAutoMovieHumanBodySources,
  IAutoMovieHumanTrunkBuild,
  IAutoMovieLoftContract,
} from "@automovie/interface";

import { humanTrunkBuildDefine } from "../../trunk/trunk-build/humanTrunkBuildDefine";
import { humanTrunkBuildWithHead } from "../../trunk/trunk-build/humanTrunkBuildWithHead";
import { humanBodyPreparationBodyInput } from "./humanBodyPreparationBodyInput";

/** The production's two original tape passes, without raw lofts or face composition. */
export function humanBodyPreparationTrunkSource(
  context: IAutoMovieHumanBodySources.IOriginal,
  input?: IAutoMovieHumanBodyLane.IInput,
): IAutoMovieHumanTrunkBuild.IOutput {
  if (context.trunk !== undefined) return context.trunk;
  const diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [];
  const original: IAutoMovieHumanTrunkBuild.IInput =
    humanTrunkBuildWithHead(
      (input ?? humanBodyPreparationBodyInput(context)).trunk,
      context.common().upperSupport,
      diagnostics,
    );
  const result: IAutoMovieHumanTrunkBuild.IOutput =
    humanTrunkBuildDefine(original);
  return { ...result, diagnostics: [...diagnostics, ...result.diagnostics] };
}
