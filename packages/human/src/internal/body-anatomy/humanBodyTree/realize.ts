import { AutoMovieEngineConstruction } from "@automovie/engine";
import type { IAutoMovieConstructionDiagnostic, IAutoMovieConstructionNode, IAutoMovieConstructionRealization, IAutoMovieHumanBodyTree, IAutoMovieLoftChain, IAutoMovieLoftContract, IAutoMovieViewPart } from "@automovie/interface";
import { AutoMovieHumanConstructionView } from "../../../generation/AutoMovieHumanConstructionView";

export function realize(
  name: string,
  root: IAutoMovieConstructionNode,
  limits: IAutoMovieHumanBodyTree.ILimits,
  diagnostics: IAutoMovieLoftContract.IDiagnostic[],
  sources?: ReadonlyMap<string, IAutoMovieViewPart>,
): IAutoMovieHumanBodyTree.IOutput {
  const result: IAutoMovieConstructionRealization.IWithoutSkin =
    AutoMovieEngineConstruction.realize(
      { name, root },
      {
        chord: limits.gap * AutoMovieHumanConstructionView.METRES,
        skin: false,
        sources,
      },
    );
  diagnostics.push(
    ...result.diagnostics.map(
      (
        d: IAutoMovieConstructionDiagnostic,
      ): IAutoMovieLoftContract.IDiagnostic => ({
        producer: `tree.${d.node}`,
        level: 3,
        contract: d.contract,
        detail: d.detail,
      }),
    ),
  );
  // Each join's blend as the realization built it, named as its node, a
  // face of the realized body beside the parts' faces.
  return {
    chains: [
      ...result.chains,
      ...result.joins.map(
        (j: IAutoMovieConstructionRealization.IJoin): IAutoMovieLoftChain =>
          j.blend.chain,
      ),
    ],
    body: result.body,
  };
}
