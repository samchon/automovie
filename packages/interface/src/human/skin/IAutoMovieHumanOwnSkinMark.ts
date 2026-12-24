import type { IAutoMovieHumanSkinMark } from "./IAutoMovieHumanSkinMark";

/**
 * A kind of mark that no word names, stated by what it does to the skin.
 *
 * Without `sites` it lies on every skin that a mark may reach, and without `sizeMm` it
 * is 5 mm wide.
 */
export interface IAutoMovieHumanOwnSkinMark extends IAutoMovieHumanSkinMark {
  /**
   * Marks per square centimetre of rest surface at the full amount; omitted, 1.
   *
   * @minimum 0
   * @maximum 40
   */
  perSquareCm?: number;

  /**
   * Epidermal melanin volume fraction that a full mark adds, or takes below zero;
   * omitted, 0.
   *
   * @minimum -0.5
   * @maximum 0.5
   */
  melanin?: number;

  /**
   * Dermal blood volume fraction that a full mark adds, or takes below zero; omitted, 0.
   *
   * @minimum -0.32
   * @maximum 0.32
   */
  blood?: number;

  /**
   * Width over which the edge fades, as a share of the radius; omitted, 0.25.
   *
   * @minimum 0
   * @maximum 1
   */
  edge?: number;

  /**
   * How far the outline departs from a circle, as a share of the radius; omitted, 0.15.
   *
   * @minimum 0
   * @maximum 0.9
   */
  uneven?: number;

  /**
   * Height of the skin under a full mark, millimetres, below zero for a pit; omitted, 0.
   *
   * @minimum -5
   * @maximum 5
   */
  heightMm?: number;
}
