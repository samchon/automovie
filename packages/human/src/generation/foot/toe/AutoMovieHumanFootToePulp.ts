import { humanFootToePulpPrepareFactor } from "../../../internal/digit/foot-toe-pulp/humanFootToePulpPrepareFactor";

/**
 * A toe's pulp: the distal pad's widening of the shaft, a factor of 1 along
 * the proximal half of the line, rising by a monotone cubic from
 * {@link FROM} to {@link AT} of the line to the toe's pulp ratio (the hallux's
 * is 1.1, a lesser toe's 1.02, reference medians) and holding it to the tip.
 * Own axis: the toe's line, the pad being the toe's contact with the floor.
 */
export namespace AutoMovieHumanFootToePulp {
  /**
   * The pulp's factor at a share of the line.
   *
   * @param index Which toe, 0 for the hallux.
   * @returns The factor by ratio along the line from the metatarsal head.
   */
  export function prepareFactor(index: number): (ratio: number) => number {
    return humanFootToePulpPrepareFactor(index);
  }
}
