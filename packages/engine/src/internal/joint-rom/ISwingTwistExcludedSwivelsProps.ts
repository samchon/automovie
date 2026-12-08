import type {
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointRotationFrame,
  IAutoMovieRestFrame,
} from "@automovie/interface";

export interface ISwingTwistExcludedSwivelsProps {
  /**
   * The basis the caller decomposes the rotation on, admitted and normalized
   * (`normalizeJointAxes`).
   */
  basis: IAutoMovieJointAxes;

  /**
   * The rest frame the caller lifts its angles by; omitted, they are clinical.
   */
  frame?: IAutoMovieRestFrame | undefined;

  /**
   * The joint's resolved range of motion; one without a swing-twist gate
   * refuses nothing.
   */
  constraint: IAutoMovieJointConstraint | null;

  /**
   * The frame the range reads the joint in (`scanJointRom`'s: the caller's
   * rig's, or `swingTwistRange.of`'s).
   */
  joint: IAutoMovieJointRotationFrame;
}
