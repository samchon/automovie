import type {
  IAutoMovieSolidJoin,
  IAutoMovieSolidRail,
} from "@automovie/interface";

import { SOLID_JOIN_FOLD_SHARES } from "../../internal/solid-join/SOLID_JOIN_FOLD_SHARES";
import { solidJoinCreate } from "../../internal/solid-join/solidJoinCreate";

/**
 * Compose merge or diff from an intersection, kept-side rails and analytic
 * ribbons. At parameter t in radians, the host ribbon starts a column at w=0
 * and the part ribbon ends it at w=1; their cross speeds use the rail chord.
 *
 * Admission reads sampled rails/domains, strict proper chart crossings only on
 * a single host face, and nine fold shares per column. These observations do
 * not certify continuous unfolding, simple multi-face rails or final mesh
 * topology. A supplied curve skips tracing and its diagnostics; its provenance
 * and prior admission remain unresolved at the pretracing caller.
 *
 * A supplied curve may be a declared loop both surfaces share
 * (`AutoMovieCoreSolidSharedCurve`), tangential over part of its turn. Its
 * `toward` reader then names each rail's side at every point, which the normals
 * cannot where they are parallel; the rails, the ribbons and every check here
 * are otherwise the traced join's own.
 */
export namespace AutoMovieCoreSolidJoin {
  /** Shares of each column read by the fold check. */
  export const FOLD_SHARES: number = SOLID_JOIN_FOLD_SHARES;

  /**
   * Compose a join.
   *
   * @param input Borrowed surfaces, seed, trace limits and live width laws.
   * @param keep Outside for a merge, inside for a diff.
   * @param projectLeanAtRail Carry the lean into the solved part rail's chart.
   * @returns The contact or null with observed diagnostics; callback exceptions
   *   propagate.
   */
  export function create(
    input: IAutoMovieSolidJoin.IInput,
    keep: IAutoMovieSolidRail.Keep,
    projectLeanAtRail: boolean = false,
  ): IAutoMovieSolidJoin.IResult {
    return solidJoinCreate(input, keep, projectLeanAtRail);
  }
}
