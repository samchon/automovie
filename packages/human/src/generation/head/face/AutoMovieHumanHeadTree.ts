import type {
  IAutoMovieConstruction,
  IAutoMovieConstructionSource,
  IAutoMovieConstructionView,
  IAutoMovieHumanHeadComposer,
  IAutoMovieHumanHeadTree,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_HEAD_TREE_COUNT } from "../../../internal/head/head-tree/HUMAN_HEAD_TREE_COUNT";
import { HUMAN_HEAD_TREE_END } from "../../../internal/head/head-tree/HUMAN_HEAD_TREE_END";
import { HUMAN_HEAD_TREE_GRAZING } from "../../../internal/head/head-tree/HUMAN_HEAD_TREE_GRAZING";
import { HUMAN_HEAD_TREE_METRES } from "../../../internal/head/head-tree/HUMAN_HEAD_TREE_METRES";
import { HUMAN_HEAD_TREE_ROWS } from "../../../internal/head/head-tree/HUMAN_HEAD_TREE_ROWS";
import { HUMAN_HEAD_TREE_SHARE } from "../../../internal/head/head-tree/HUMAN_HEAD_TREE_SHARE";
import { HUMAN_HEAD_TREE_TOLERANCE } from "../../../internal/head/head-tree/HUMAN_HEAD_TREE_TOLERANCE";
import { humanHeadTreeLeaf } from "../../../internal/head/head-tree/humanHeadTreeLeaf";
import { humanHeadTreeOf } from "../../../internal/head/head-tree/humanHeadTreeOf";
import { humanHeadTreeSource } from "../../../internal/head/head-tree/humanHeadTreeSource";
import { humanHeadTreeView } from "../../../internal/head/head-tree/humanHeadTreeView";

/**
 * The composed head as a construction tree (`IAutoMovieConstruction`), which
 * the engine realizes (`realizeConstruction`): every part a source
 * node, every merge and diff a join node, an inner part joined to its parent
 * nested inside that parent's join, all joined in build order onto the head
 * mass.
 *
 * Each source leaf borrows the composer's actual millimetre part through the
 * invocation-owned source map. Its scalar and frame callbacks reach engine
 * lofting without a declaration roundtrip. Explicit serializable declarations
 * remain a separate caliper and independent-study boundary. Each join is seeded
 * by the engine's search along the part's station line at the phase the part
 * names, its blend's chord a share of each side's normal-section radius at
 * every traced point, capped at half the lesser of the part's height and least
 * half extent (`AutoMovieHumanSeamUnion.width`), with the phase parameter for a
 * round footprint and the arc parameter for one more than twice as long as
 * wide. Lengths are metres in the head's frame: the composer's calibration
 * millimetres over a thousand. Source-leaf inputs stay in their original
 * millimetres; explicit declarations and operator distances use metres.
 */
export namespace AutoMovieHumanHeadTree {
  /**
   * Metres per calibration millimetre for explicit declarations and operator
   * distances.
   */
  export const METRES = HUMAN_HEAD_TREE_METRES;

  /**
   * Existing blend-width share of each actual normal-section radius.
   */
  export const SHARE = HUMAN_HEAD_TREE_SHARE;

  /**
   * Existing width cap as a share of the rail's nearer station end distance.
   */
  export const END = HUMAN_HEAD_TREE_END;

  /**
   * Existing trace population per join.
   */
  export const COUNT = HUMAN_HEAD_TREE_COUNT;

  /**
   * Existing join-curve gap tolerance, calibration mm.
   */
  export const TOLERANCE = HUMAN_HEAD_TREE_TOLERANCE;

  /**
   * Existing least admitted tangent-plane angle, radians.
   */
  export const GRAZING = HUMAN_HEAD_TREE_GRAZING;

  /**
   * Existing blend rows between the incident rails.
   */
  export const ROWS = HUMAN_HEAD_TREE_ROWS;

  /**
   * The head's tree.
   *
   * @param composed The composer's output.
   * @returns The tree.
   */
  export function of(
    composed: Pick<IAutoMovieHumanHeadComposer.IOutput, "massView" | "parts">,
  ): IAutoMovieConstruction {
    return humanHeadTreeOf(composed);
  }

  /**
   * Evaluate an explicit metre declaration for fixed-chart caliper bases and
   * independent eye studies. Production parts instead use leaf() and their
   * actual source context, preserving arbitrary source callbacks.
   */
  export function source(
    part: IAutoMovieViewPart,
  ): IAutoMovieHumanHeadTree.ISourceResult {
    return humanHeadTreeSource(part);
  }

  /**
   * Bind this exact evaluated-mm source through the realization context.
   */
  export function leaf(part: IAutoMovieViewPart): IAutoMovieConstructionSource {
    return humanHeadTreeLeaf(part);
  }

  /**
   * Explicit caliper/study declaration in metres, separate from production
   * leaves. Factory parallel-axis metadata is preserved; the legacy fallback
   * for other axes is a declaration adapter and does not preserve opaque
   * callbacks.
   */
  export function view(part: IAutoMovieViewPart): IAutoMovieConstructionView {
    return humanHeadTreeView(part);
  }
}
