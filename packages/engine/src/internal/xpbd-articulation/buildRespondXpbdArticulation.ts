import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import type { IRespondXpbdArticulationPrepared } from "./IRespondXpbdArticulationPrepared";
import type { RespondXpbdArticulationFactor } from "./RespondXpbdArticulationFactor";
import { prepareXpbdArticulationPropagation } from "./prepareXpbdArticulationPropagation";

/**
 * Build and factor one tree for a position pass; none when singular.
 */
export function buildRespondXpbdArticulation(
  top: AutoMovieEngineXpbdArticulation.INode,
  factor: RespondXpbdArticulationFactor,
): IRespondXpbdArticulationPrepared | null {
  const tree: AutoMovieEngineXpbdArticulation.ITree =
    top.readTree!();
  const factored: AutoMovieEngineXpbdArticulation.IFactor | null = factor(tree);
  if (factored === null) return null;
  return {
    tree,
    propagate: prepareXpbdArticulationPropagation(
      tree,
      factored,
      false,
    ),
    coordinates: tree.edges.map(({ joint }): (number | null)[] => {
      const relative: IAutoMovieQuaternion = joint.relation();
      const angles: readonly number[] | undefined =
        joint.axes.length > 0 && joint.joint.range === undefined
          ? joint.chart?.nearest(relative)
          : undefined;
      return joint.axes.map((axis): number | null =>
        axis.coordinate(relative, angles),
      );
    }),
  };
}
