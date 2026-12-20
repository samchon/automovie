import { AutoMovieGeometryConstruction } from "@automovie/geometry";
import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieConstructionNode,
  IAutoMovieConstructionRealization,
  IAutoMovieHumanBodyTree,
  IAutoMovieLoftChain,
  IAutoMovieLoftContract,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_CONSTRUCTION_VIEW_METRES } from "../../construction/construction-view/HUMAN_CONSTRUCTION_VIEW_METRES";

/**
 * Realize a subtree's operators and publish its shared boundaries without drawing an unused engine skin.
 *
 * @param name The construction's name.
 * @param root The subtree.
 * @param limits The trace limits and the skin's chord.
 * @param diagnostics Where every premise the tree could not keep is recorded.
 * @returns The chains and the realized body.
 */
export function humanBodyTreeRealize(
  name: string,
  root: IAutoMovieConstructionNode,
  limits: IAutoMovieHumanBodyTree.ILimits,
  diagnostics: IAutoMovieLoftContract.IDiagnostic[],
  sources?: ReadonlyMap<string, IAutoMovieViewPart>,
): IAutoMovieHumanBodyTree.IOutput {
  const result: IAutoMovieConstructionRealization.IWithoutSkin =
    AutoMovieGeometryConstruction.realize(
      { name, root },
      {
        chord: limits.gap * HUMAN_CONSTRUCTION_VIEW_METRES,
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
        ...(d.findings === undefined ? {} : { findings: d.findings }),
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
