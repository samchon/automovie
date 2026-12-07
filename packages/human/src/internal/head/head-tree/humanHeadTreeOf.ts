import type {
  IAutoMovieConstruction,
  IAutoMovieConstructionCurvatureWidth,
  IAutoMovieConstructionJoin,
  IAutoMovieConstructionNode,
  IAutoMovieHumanHeadComposer,
  IAutoMovieHumanHeadFeatures,
} from "@automovie/interface";

import { humanSeamUnionWidth } from "../../seam/seam-union/humanSeamUnionWidth";
import { HUMAN_HEAD_TREE_COUNT } from "./HUMAN_HEAD_TREE_COUNT";
import { HUMAN_HEAD_TREE_END } from "./HUMAN_HEAD_TREE_END";
import { HUMAN_HEAD_TREE_GRAZING } from "./HUMAN_HEAD_TREE_GRAZING";
import { HUMAN_HEAD_TREE_METRES } from "./HUMAN_HEAD_TREE_METRES";
import { HUMAN_HEAD_TREE_ROWS } from "./HUMAN_HEAD_TREE_ROWS";
import { HUMAN_HEAD_TREE_SHARE } from "./HUMAN_HEAD_TREE_SHARE";
import { HUMAN_HEAD_TREE_TOLERANCE } from "./HUMAN_HEAD_TREE_TOLERANCE";

/**
 * The head's tree.
 *
 * @param composed The composer's output.
 * @returns The tree.
 * @evidence contracts/common.md#principled-implementation Nests each actual child under its named parent, then folds top-level parts onto the actual head-mass leaf in authored order.
 * @evidence contracts/common.md#clear-and-simple-design Separate subtree and root passes express containment without sharing solid nodes.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts It adds no corrective movement, source replacement or synthetic successful join.
 * @evidence contracts/common.md#meaningful-documentation States that Composer supplies original source leaves while the engine owns realization.
 * @evidence contracts/performance.md#efficient-algorithms Two O(P) passes and a P-entry temporary map.
 * @evidence contracts/performance.md#reuse-equivalent-work Reuses every supplied leaf and the same feature join contract.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Returns the caller-owned tree; the temporary subtree map is released after construction.
 */
export function humanHeadTreeOf(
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

/**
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
    share: HUMAN_HEAD_TREE_SHARE,
    cap:
      humanSeamUnionWidth(
        feature.size.height,
        feature.size.halfExtent,
      ) *
      HUMAN_HEAD_TREE_METRES,
    end: HUMAN_HEAD_TREE_END,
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
    count: HUMAN_HEAD_TREE_COUNT,
    rows: HUMAN_HEAD_TREE_ROWS,
    tolerance: HUMAN_HEAD_TREE_TOLERANCE * HUMAN_HEAD_TREE_METRES,
    grazing: HUMAN_HEAD_TREE_GRAZING,
  };
}

interface IJoinSearch {
  phase: number;
  from: number;
  to: number;
}
