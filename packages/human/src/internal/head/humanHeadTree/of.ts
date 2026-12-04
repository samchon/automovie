import type { IAutoMovieConstruction, IAutoMovieConstructionCurvatureWidth, IAutoMovieConstructionJoin, IAutoMovieConstructionNode, IAutoMovieHumanHeadComposer, IAutoMovieHumanHeadFeatures } from "@automovie/interface";
import { AutoMovieHumanSeamUnion } from "../../../lofting/AutoMovieHumanSeamUnion";

import { METRES } from "./METRES";
import { SHARE } from "./SHARE";
import { END } from "./END";
import { COUNT } from "./COUNT";
import { TOLERANCE } from "./TOLERANCE";
import { GRAZING } from "./GRAZING";
import { ROWS } from "./ROWS";

export function of(
  composed: Pick<IAutoMovieHumanHeadComposer.IOutput, "massView" | "parts">,
): IAutoMovieConstruction {
  // Each part's subtree: its own view, joined in order by its inner parts.
  const subtree: Map<string, IAutoMovieConstructionNode> = new Map();
  for (const placed of composed.parts)
    subtree.set(placed.feature.part.name, placed.view);
  for (const placed of composed.parts) {
    if (placed.feature.parent === "head.mass") continue;
    const parent: IAutoMovieConstructionNode | undefined = subtree.get(
      placed.feature.parent,
    );
    if (parent !== undefined)
      subtree.set(
        placed.feature.parent,
        join(placed, parent, subtree.get(placed.feature.part.name)!),
      );
  }

  // The head: the mass, every part straight on it joined in turn.
  let root: IAutoMovieConstructionNode = composed.massView;
  for (const placed of composed.parts)
    if (placed.feature.parent === "head.mass")
      root = join(placed, root, subtree.get(placed.feature.part.name)!);
  return { name: "head", root };
}

/*
 * A join node of a part onto its host.
 */
function join(
  placed: IAutoMovieHumanHeadComposer.IPlaced,
  host: IAutoMovieConstructionNode,
  part: IAutoMovieConstructionNode,
): IAutoMovieConstructionJoin {
  const feature: IAutoMovieHumanHeadFeatures.IFeature = placed.feature;
  // A dome crosses its parent between its base and its apex; a long one
  // is searched across its middle, where its wall stands steepest.
  const search: IJoinSearch =
    feature.search ?? {
      phase: feature.elongated === true ? Math.PI / 2 : 0,
      from: 0,
      to: 1,
    };
  const width: IAutoMovieConstructionCurvatureWidth = {
    type: "curvature",
    share: SHARE,
    cap:
      AutoMovieHumanSeamUnion.width(
        feature.size.height,
        feature.size.halfExtent,
      ) *
      METRES,
    end: END,
  };
  return {
    type: "join",
    kind: feature.join,
    name: `blend.${feature.part.name}`,
    host,
    part,
    seed: {
      type: "search",
      partFace: feature.part.name,
      hostFace: feature.material?.name ?? feature.parent,
      phase: search.phase,
      from: search.from,
      to: search.to,
    },
    parameter:
      feature.elongated === true ? { type: "arc" } : { type: "phase" },
    partWidth: width,
    hostWidth: width,
    continuity: "G2",
    count: COUNT,
    rows: ROWS,
    tolerance: TOLERANCE * METRES,
    grazing: GRAZING,
  };
}

interface IJoinSearch {
  phase: number;
  from: number;
  to: number;
}
