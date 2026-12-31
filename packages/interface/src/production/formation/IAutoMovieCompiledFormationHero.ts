import type { IAutoMovieTransform } from "../../geometry/primitive/IAutoMovieTransform";

/**
 * One formation slot promoted out of anonymous batches into an explicit actor.
 * Its base transform precedes source-authored hero performance.
 *
 * With `from` or `to` the actor replaces the slot on `[from, to)` alone. The slot
 * is then an anonymous member at every other second and counts as one.
 */
export interface IAutoMovieCompiledFormationHero {
  /** Exact promoted slot. */
  slot: number;

  /** Named explicit scene-node id. */
  actor: string;

  /** Compiler-owned base transform before source-authored performance. */
  transform: IAutoMovieTransform;

  /** First shot second at which the actor replaces the slot. Omitted: from the beginning. */
  from?: number;

  /** Shot second from which the slot stands again. Omitted: never. */
  to?: number;
}
