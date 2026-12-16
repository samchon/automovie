import type {
  IAutoMovieConstruction,
  IAutoMovieConstructionCurvatureWidth,
  IAutoMovieConstructionJoin,
  IAutoMovieConstructionNode,
  IAutoMovieHumanHeadComposer,
  IAutoMovieHumanHeadFeatures,
} from "@automovie/interface";

import { humanSeamUnionWidth } from "../../seam/seam-union/humanSeamUnionWidth";
import { HUMAN_HEAD_INNER_PARTS_INSET } from "../head-inner-parts/HUMAN_HEAD_INNER_PARTS_INSET";
import { HUMAN_MOUTH_PITCH } from "../mouth/HUMAN_MOUTH_PITCH";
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
  // At the midline each section centre bisects the chord from stomion to
  // labrale. Its outer end gives a regular seed away from the oral slit.
  const upper: boolean = feature.part.name === "lip.upper";
  const lip: boolean = upper || feature.part.name === "lip.lower";
  // A lip has one half-aperture for its inner fillet. For the nasal tip
  // only the part of the cap above the ridge is available to the blend.
  const height: number = lip
    ? HUMAN_MOUTH_PITCH
    : feature.part.name === "nose.lobule"
      ? Math.min(feature.size.height, feature.part.stations.at(-1)! - feature.contact)
      : feature.size.height;
  // A dome crosses its parent between its base and its apex; a long one
  // is searched across its middle, where its wall stands steepest.
  const search: IJoinSearch =
    feature.search ?? {
      phase: feature.elongated === true ? Math.PI / 2 : 0,
      from: 0,
      to: 1,
    };
  // The nasal tip, wing and opening meet within the same strip of skin.
  // Bound their adjoining fillets by the overlap reserved at the root.
  const halfExtent: number = feature.part.name.startsWith("nose.")
    ? Math.min(feature.size.halfExtent, HUMAN_HEAD_INNER_PARTS_INSET)
    : feature.size.halfExtent;
  const width: IAutoMovieConstructionCurvatureWidth = {
    type: "curvature",
    share: HUMAN_HEAD_TREE_SHARE,
    cap: humanSeamUnionWidth(height, halfExtent) * HUMAN_HEAD_TREE_METRES,
    end: HUMAN_HEAD_TREE_END,
  };
  return {
    type: "join",
    kind: feature.join,
    name: `blend.${feature.part.name}`,
    host,
    part,
    seed: lip ? {
      type: "point",
      partFace: feature.part.name,
      hostFace: feature.parent,
      part: { station: 0, phase: upper ? 0 : Math.PI },
      host: {
        station: (2 * feature.part.axis.at(0).origin[1] - feature.seed[1]) * HUMAN_HEAD_TREE_METRES,
        phase: 0,
      },
    } : {
      type: "search",
      partFace: feature.part.name,
      hostFace: feature.material?.name ?? feature.parent,
      phase: search.phase,
      ...(feature.elongated && !feature.search ? { phases: 4 } : {}),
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
