import type { IAutoMovieHumanBodyTree, IAutoMovieHumanNamedSource, IAutoMovieHumanSourceRealization, IAutoMovieHumanTrunkBuild, IAutoMovieLoftContract } from "@automovie/interface";
import { AutoMovieHumanSiteViewPart } from "../../../generation/AutoMovieHumanSiteViewPart";
import { AutoMovieHumanTrunkViewPart } from "../../../generation/AutoMovieHumanTrunkViewPart";

import { define } from "./define";

export function create(
  input: IAutoMovieHumanTrunkBuild.IInput,
  prepared?: IAutoMovieHumanTrunkBuild.IOutput,
): IAutoMovieHumanTrunkBuild.IOutput {
  const original: IAutoMovieHumanTrunkBuild.IOutput =
    prepared ?? define(input);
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
        ? AutoMovieHumanSiteViewPart.loft(source.result)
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
    trunk: failed.has(AutoMovieHumanTrunkViewPart.NAME)
      ? null
      : original.trunk,
    masses: original.masses.filter(
      (mass: IAutoMovieHumanBodyTree.IFold): boolean =>
        !failed.has(mass.partFace),
    ),
    diagnostics,
    sources,
  };
}
