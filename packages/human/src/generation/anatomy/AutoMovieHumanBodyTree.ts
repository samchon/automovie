import type {
  IAutoMovieConstructionJoin,
  IAutoMovieConstructionNode,
  IAutoMovieHumanBodyTree,
  IAutoMovieHumanNamedSource,
  IAutoMovieLoftContract,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanBodyTreeContext } from "../../internal/body-anatomy/body-tree/humanBodyTreeContext";
import { humanBodyTreeJoin } from "../../internal/body-anatomy/body-tree/humanBodyTreeJoin";
import { humanBodyTreeMassFold } from "../../internal/body-anatomy/body-tree/humanBodyTreeMassFold";
import { humanBodyTreeRealize } from "../../internal/body-anatomy/body-tree/humanBodyTreeRealize";
import { humanBodyTreeSources } from "../../internal/body-anatomy/body-tree/humanBodyTreeSources";

/**
 * The body's construction tree (#3044, construction step 2; #3047 to #3051)
 * and its realization by the engine (`realizeConstruction`): every
 * part a view node, every fold a merge join whose trace starts at a search
 * seed and whose blend is a rolling fold of the caller's radius, the host
 * always the whole subtree built so far, so a part merges onto the faces its
 * hosts already share. The engine traces, blends and trims; this module
 * requests its operator/boundary records without an unused final skin.
 * Human's surface consumer draws the published body with its own attributes.
 *
 * Publication: the realized body of trimmed faces as the engine published it
 * (`IAutoMovieHumanBodyCalibration.bodies`), its faces the parts' chains and
 * the joins' blend chains, every shared boundary one set of points. A join's
 * curve may cross from the face its seed named onto a neighbouring host face
 * (a leg's fold onto a gluteal mass's blend); the body keeps those crossings,
 * which a per-join merge record on one host face cannot.
 */
export namespace AutoMovieHumanBodyTree {
  /**
   * A fold's join node on a host subtree.
   *
   * @param host The subtree built so far.
   * @param fold The joined subtree and its fold.
   * @param limits The trace limits.
   * @returns The join node, metres.
   */
  export function join(
    host: IAutoMovieConstructionNode,
    fold: IAutoMovieHumanBodyTree.IFold,
    limits: IAutoMovieHumanBodyTree.ILimits,
  ): IAutoMovieConstructionJoin {
    return humanBodyTreeJoin(host, fold, limits);
  }

  /**
   * Resolve a declared mass fold only when assembling its actual tree.
   */
  export function massFold(
    fold: IAutoMovieHumanBodyTree.IFold,
    sources: readonly IAutoMovieHumanNamedSource[],
    diagnostics: IAutoMovieLoftContract.IDiagnostic[],
  ): IAutoMovieHumanBodyTree.IFold | null {
    return humanBodyTreeMassFold(fold, sources, diagnostics);
  }

  /**
   * Bind every original leaf to its identical invocation-owned millimetre
   * source. Unchanged source subtrees retain identity, including the head.
   * A missing original is a named premise failure, never a sampled fallback.
   */
  export function sources(
    root: IAutoMovieConstructionNode | null,
    parts: ReadonlyMap<string, IAutoMovieViewPart>,
    diagnostics: IAutoMovieLoftContract.IDiagnostic[],
  ): IAutoMovieConstructionNode | null {
    return humanBodyTreeSources(root, parts, diagnostics);
  }

  /** Retain only each builder's last actual original, including failed replacements. */
  export function context(
    head: ReadonlyMap<string, IAutoMovieViewPart> | undefined,
    records: IAutoMovieHumanBodyTree.ContextRecords,
  ): ReadonlyMap<string, IAutoMovieViewPart> {
    return humanBodyTreeContext(head, records);
  }

  /**
   * Realize a subtree's operators and publish its shared boundaries without drawing an unused engine skin.
   *
   * @param name The construction's name.
   * @param root The subtree.
   * @param limits The trace limits and the skin's chord.
   * @param diagnostics Where every premise the tree could not keep is recorded.
   * @returns The chains and the realized body.
   */
  export function realize(
    name: string,
    root: IAutoMovieConstructionNode,
    limits: IAutoMovieHumanBodyTree.ILimits,
    diagnostics: IAutoMovieLoftContract.IDiagnostic[],
    sources?: ReadonlyMap<string, IAutoMovieViewPart>,
  ): IAutoMovieHumanBodyTree.IOutput {
    return humanBodyTreeRealize(name, root, limits, diagnostics, sources);
  }
}
