import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanFootSectors,
} from "@automovie/interface";

import * as implementation from "../internal/foot/humanFootSectors";

/**
 * A section ring of pieces, each owning a fixed run of the ring's phases (its
 * share of the control points) and read by arclength within it, so every
 * junction, and with it every guide, stands at a fixed phase on every section.
 */
export namespace AutoMovieHumanFootSectors {
  /** A piece read by its arclength. */
  export function piece(
    points: AutoMovieVector2Tuple[],
  ): IAutoMovieHumanFootSectors.IPiece {
    return implementation.piece(points);
  }

  /**
   * Pieces joined into a ring over their fixed shares.
   *
   * @param pieces The pieces in ring order.
   * @param shares Each piece's share of the ring's control points.
   * @param miss Told when a cleft lies outside the listed pieces, which then answer their nearest point.
   */
  export function join(
    pieces: IAutoMovieHumanFootSectors.IPiece[],
    shares: readonly number[],
    miss?: IAutoMovieHumanFootSectors.JoinMiss,
  ): IAutoMovieHumanFootSectors.ISectors {
    return implementation.join(pieces, shares, miss);
  }
}
