import type { IAutoMovieSweep } from "./IAutoMovieSweep";

/**
 * A sweep whose sections are paired by the parameter of their curves.
 *
 * Simple concave sections and holes are allowed, and a polygon's corners are
 * carried from section to section. Any other curve is read at 512 parameters,
 * evenly spaced, and is straight between two of them, so a bend narrower than
 * their distance can be missed. No radius belongs to a direction here, so guides
 * and features have no meaning.
 */
export interface IAutoMovieSweepByParameter extends IAutoMovieSweep.IBase {
  /** Discriminator. */
  correspondence: "parameter";

  /**
   * Key sections in strictly increasing finite station order, with at least one
   * entry. Every station has the same number of holes.
   *
   * @minItems 1
   */
  stations: IAutoMovieSweep.IParameterStation[];

  /** Guides correct radii by direction, which this sweep does not have. */
  guides?: never;

  /** Features correct radii by direction, which this sweep does not have. */
  features?: never;
}
