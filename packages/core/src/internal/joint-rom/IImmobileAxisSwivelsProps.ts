import type {
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieRestFrame,
} from "@automovie/interface";

export interface IImmobileAxisSwivelsProps {
  /**
   * The joint's clinical basis, admitted and normalized
   * (`normalizeJointAxes`).
   */
  basis: IAutoMovieJointAxes;

  /**
   * The rest frame lifting the joint's rest-relative angles to clinical ones;
   * omitted, they are clinical.
   */
  frame?: IAutoMovieRestFrame | undefined;

  /**
   * The joint's resolved range of motion; an axis with a `null` interval is
   * immobile at its clinical zero.
   */
  constraint: IAutoMovieJointConstraint | null;
}
