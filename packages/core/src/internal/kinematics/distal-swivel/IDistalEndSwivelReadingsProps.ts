import type {
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieRestFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IDistalEndSwivelReadingsProps {
  /**
   * The end joint's clinical basis, admitted and normalized
   * (`normalizeJointAxes`), in the proximal order.
   */
  basis: IAutoMovieJointAxes;

  /**
   * The rest frame lifting the joint's rest-relative angles to clinical ones;
   * omitted, they are clinical.
   */
  frame?: IAutoMovieRestFrame | undefined;

  /** The joint's resolved range of motion. */
  constraint: IAutoMovieJointConstraint | null;

  /**
   * The mid segment's long axis in the end joint's rest frame (`rest^-1 u`),
   * unit.
   */
  axis: IAutoMovieVector3;
}
