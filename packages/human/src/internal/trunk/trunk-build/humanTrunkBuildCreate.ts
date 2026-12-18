import type {
  IAutoMovieHumanBodyTree,
  IAutoMovieHumanNamedSource,
  IAutoMovieHumanSourceRealization,
  IAutoMovieHumanTrunkBuild,
  IAutoMovieLoftContract,
} from "@automovie/interface";

import { humanSiteViewPartLoft } from "../../calibration/site-view-part/humanSiteViewPartLoft";
import { HUMAN_TRUNK_VIEW_PART_NAME } from "../trunk-view-part/HUMAN_TRUNK_VIEW_PART_NAME";
import { humanTrunkBuildDefine } from "./humanTrunkBuildDefine";

/**
 * Build the trunk subtree.
 *
 * @param input The views, the merged tapes and the masses' laws.
 * @returns The chains, the merges and the diagnostics.
 */
export function humanTrunkBuildCreate(
  input: IAutoMovieHumanTrunkBuild.IInput,
  prepared?: IAutoMovieHumanTrunkBuild.IOutput,
): IAutoMovieHumanTrunkBuild.IOutput {
  const original: IAutoMovieHumanTrunkBuild.IOutput =
    prepared ?? humanTrunkBuildDefine(input);
  const diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [
    ...original.diagnostics,
  ];
  const sources: IAutoMovieHumanNamedSource[] = [...original.sources];
  const last: Map<string, IAutoMovieHumanNamedSource> = new Map(
    sources.map(
      (
        source: IAutoMovieHumanNamedSource,
      ): [string, IAutoMovieHumanNamedSource] => [source.name, source],
    ),
  );
  const failed: Set<string> = new Set();
  for (const source of last.values()) {
    const result: IAutoMovieHumanSourceRealization =
      source.result.loft === null
        ? humanSiteViewPartLoft(source.result)
        : source.result;
    if (result !== source.result) sources.push({ name: source.name, result });
    diagnostics.push(
      ...result.diagnostics.slice(source.result.diagnostics.length),
    );
    if (
      result.loft?.chain === null ||
      result.loft?.chain === undefined ||
      result.loft.surface === null
    )
      failed.add(source.name);
  }
  return {
    sections: original.sections,
    trunk: failed.has(HUMAN_TRUNK_VIEW_PART_NAME)
      ? null
      : original.trunk,
    masses: original.masses.filter(
      (mass: IAutoMovieHumanBodyTree.IFold): boolean =>
        !failed.has(mass.partFace),
    ),
    legReliefs: original.legReliefs,
    diagnostics,
    sources,
  };
}
