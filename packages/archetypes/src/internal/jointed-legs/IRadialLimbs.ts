import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelJointBall,
} from "@automovie/interface";

/** Soft limbs spread evenly round the model's `Z` axis, such as tentacles. */
export interface IRadialLimbs<D extends string, Id extends string> {
  /**
   * How many there are.
   *
   * @type uint32
   */
  count: number;

  /**
   * The straight links of one limb. Links of the length `s` leave a limb bent to
   * the radius of curvature `r` by `s * s / (8 * r)`.
   *
   * @type uint32
   * @minimum 1
   */
  links: number;

  /** The first link's part of the limb of an index from 0. */
  part: (index: number) => string;

  /** Its first joint. Link `k` from 2 adds `Link<k>` to both names. */
  joint: (index: number) => Id;

  /** A limb's radius. */
  radius: IAutoMovieModelDeclaration.IBind<number, D>;

  /** The middle of its root, the first limb's toward `+X`. */
  root: IRadialLimbs.IPlace<D>;

  /** The middle of its tip. */
  tip: IRadialLimbs.IPlace<D>;

  /** The joint that the limb's first one rides; the model's root when absent. */
  rides?: (index: number) => Id;

  /** How far each joint turns; positive flexion spreads the limb outward. */
  limits: Pick<IAutoMovieModelJointBall, "flexion" | "abduction" | "twist">;

  /** The limbs' colour. */
  color: string;
}
export namespace IRadialLimbs {
  /** A place in the half plane of a limb. */
  export interface IPlace<D extends string> {
    /** Along `Z`. */
    along: IAutoMovieModelDeclaration.IBind<number, D>;

    /** From the `Z` axis. */
    out: IAutoMovieModelDeclaration.IBind<number, D>;
  }
}
